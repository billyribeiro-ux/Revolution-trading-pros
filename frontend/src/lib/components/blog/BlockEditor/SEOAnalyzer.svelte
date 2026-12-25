<script lang="ts">
	/**
	 * SEO Analyzer - Enterprise-Grade SEO Analysis
	 * ==============================================
	 * Real-time SEO scoring with server-side validation
	 * and client-side fallback for optimal performance.
	 *
	 * Features:
	 * - Server-side SEO validation via Rust backend
	 * - Client-side fallback if API fails
	 * - 5-second result caching
	 * - 500ms debounced validation on content changes
	 * - Comprehensive analysis (title, meta, content, readability, structure)
	 *
	 * @version 2.0.0
	 * @author Revolution Trading Pros
	 */

	import { API_BASE_URL } from '#lib/api/config.js';
	import { getAuthToken } from '#lib/stores/auth.svelte.js';
	import { SvelteSet } from 'svelte/reactivity';
	import type { SEOAnalysis, HeadingNode } from './types';

	// ═══════════════════════════════════════════════════════════════════════════
	// TYPES
	// ═══════════════════════════════════════════════════════════════════════════

	interface SeoValidationRequest {
		title: string;
		meta_description: string | null;
		content_blocks: unknown[];
		slug: string;
		focus_keyword: string | null;
	}

	interface SeoValidationResponse {
		score: number;
		grade: string;
		issues: SeoIssue[];
		suggestions: string[];
		keyword_density: number;
		readability_score: number;
		word_count: number;
		reading_time_minutes: number;
		heading_structure: HeadingNode[];
		links: LinksAnalysis;
		images_without_alt: number;
		category_scores: CategoryScores;
	}

	interface SeoIssue {
		type: 'error' | 'warning' | 'info' | 'success';
		category: string;
		message: string;
		impact?: string;
	}

	interface LinksAnalysis {
		internal_count: number;
		external_count: number;
		ratio: number;
		nofollow_count: number;
		broken_count: number;
	}

	interface CategoryScores {
		title_score: number;
		meta_score: number;
		content_score: number;
		readability_score: number;
		keyword_score: number;
		structure_score: number;
	}

	interface CachedResult {
		analysis: SEOAnalysis;
		timestamp: number;
		hash: string;
	}

	interface AnalysisRequest {
		title: string;
		content: string;
		contentBlocks: unknown[];
		metaDescription: string;
		focusKeyword: string;
		slug: string;
		onAnalysisComplete?: (analysis: SEOAnalysis) => void;
	}

	interface AnalysisResult {
		analysis: SEOAnalysis;
		apiError: string | null;
		usedFallback: boolean;
	}

	interface Props {
		title: string;
		content: string;
		contentBlocks?: unknown[];
		metaDescription?: string;
		focusKeyword?: string;
		slug?: string;
		onAnalysisComplete?: (analysis: SEOAnalysis) => void;
	}

	let props: Props = $props();
	const title = $derived(props.title);
	const content = $derived(props.content);
	const contentBlocks = $derived(props.contentBlocks ?? []);
	const metaDescription = $derived(props.metaDescription ?? '');
	const focusKeyword = $derived(props.focusKeyword ?? '');
	const slug = $derived(props.slug ?? '');
	const onAnalysisComplete = $derived(props.onAnalysisComplete);

	// ═══════════════════════════════════════════════════════════════════════════
	// STATE
	// ═══════════════════════════════════════════════════════════════════════════

	let expandedCategories = new SvelteSet<string>(['overall', 'title', 'content']);

	/** Caching - 5 second TTL */
	const CACHE_TTL_MS = 5000;
	let cachedResult: CachedResult | null = null;

	/** Debouncing - 500ms delay */
	const DEBOUNCE_MS = 500;
	let debounceTimer: ReturnType<typeof setTimeout> | null = null;
	let resolveDebounce: ((value: AnalysisResult | null) => void) | null = null;

	let analysisRequest = $derived<AnalysisRequest>({
		title,
		content,
		contentBlocks,
		metaDescription,
		focusKeyword,
		slug,
		onAnalysisComplete
	});
	let analysisPromise = $derived(debounceAnalysis(analysisRequest));

	// ═══════════════════════════════════════════════════════════════════════════
	// CACHE HELPERS
	// ═══════════════════════════════════════════════════════════════════════════

	/** Generate hash for cache key */
	function generateCacheHash(request: AnalysisRequest): string {
		const data = `${request.title}|${request.metaDescription}|${request.content}|${request.slug}|${request.focusKeyword}`;
		let hash = 0;
		for (let i = 0; i < data.length; i++) {
			const char = data.charCodeAt(i);
			hash = (hash << 5) - hash + char;
			hash = hash & hash;
		}
		return hash.toString(16);
	}

	/** Check if cache is valid */
	function isCacheValid(hash: string): boolean {
		if (!cachedResult) return false;
		const now = Date.now();
		const isExpired = now - cachedResult.timestamp > CACHE_TTL_MS;
		const hashMatch = cachedResult.hash === hash;
		return !isExpired && hashMatch;
	}

	/** Set cache */
	function setCache(hash: string, analysisResult: SEOAnalysis): void {
		cachedResult = {
			analysis: analysisResult,
			timestamp: Date.now(),
			hash
		};
	}

	// ═══════════════════════════════════════════════════════════════════════════
	// API INTEGRATION
	// ═══════════════════════════════════════════════════════════════════════════

	/** Call backend SEO validation API */
	async function callSeoApi(request: AnalysisRequest): Promise<SeoValidationResponse | null> {
		const token = getAuthToken();

		const requestBody: SeoValidationRequest = {
			title: request.title,
			meta_description: request.metaDescription || null,
			content_blocks:
				request.contentBlocks.length > 0
					? request.contentBlocks
					: extractBlocksFromContent(request.content),
			slug: request.slug,
			focus_keyword: request.focusKeyword || null
		};

		try {
			const response = await fetch(`${API_BASE_URL}/api/cms/seo/validate`, {
				method: 'POST',
				headers: {
					'Content-Type': 'application/json',
					Accept: 'application/json',
					...(token ? { Authorization: `Bearer ${token}` } : {})
				},
				credentials: 'include',
				body: JSON.stringify(requestBody)
			});

			if (!response.ok) {
				const errorData = await response.json().catch(() => ({}));
				throw new Error(errorData.error || `API error: ${response.status}`);
			}

			return await response.json();
		} catch (err) {
			console.warn('[SEOAnalyzer] API call failed, using fallback:', err);
			throw err;
		}
	}

	/** Extract pseudo-blocks from HTML content for API */
	function extractBlocksFromContent(htmlContent: string): unknown[] {
		const blocks: unknown[] = [];

		// Extract paragraphs
		const paragraphs = htmlContent.match(/<p[^>]*>(.*?)<\/p>/gi) || [];
		paragraphs.forEach((p, i) => {
			blocks.push({
				id: `p-${i}`,
				type: 'paragraph',
				content: { html: p, text: stripHtml(p) }
			});
		});

		// Extract headings
		const headings = htmlContent.match(/<h([1-6])[^>]*>(.*?)<\/h[1-6]>/gi) || [];
		headings.forEach((h, i) => {
			const levelMatch = h.match(/<h([1-6])/i);
			const level = levelMatch ? parseInt(levelMatch[1], 10) : 2;
			blocks.push({
				id: `h-${i}`,
				type: 'heading',
				content: { text: stripHtml(h) },
				settings: { level }
			});
		});

		// Extract images
		const images = htmlContent.match(/<img[^>]*>/gi) || [];
		images.forEach((img, i) => {
			const srcMatch = img.match(/src="([^"]*)"/i);
			const altMatch = img.match(/alt="([^"]*)"/i);
			blocks.push({
				id: `img-${i}`,
				type: 'image',
				content: {
					mediaUrl: srcMatch ? srcMatch[1] : '',
					mediaAlt: altMatch ? altMatch[1] : ''
				}
			});
		});

		// If no structured content found, treat as single text block
		if (blocks.length === 0 && htmlContent.trim()) {
			blocks.push({
				id: 'text-0',
				type: 'paragraph',
				content: { html: htmlContent, text: stripHtml(htmlContent) }
			});
		}

		return blocks;
	}

	/** Convert API response to SEOAnalysis format */
	function convertApiResponse(response: SeoValidationResponse): SEOAnalysis {
		return {
			score: response.score,
			grade: response.grade as 'A' | 'B' | 'C' | 'D' | 'F',
			issues: response.issues.map((issue) => ({
				type: issue.type,
				category: issue.category as SEOAnalysis['issues'][0]['category'],
				message: issue.message,
				impact: issue.impact as 'high' | 'medium' | 'low' | undefined
			})),
			suggestions: response.suggestions,
			keywordDensity: response.keyword_density,
			readabilityScore: getReadabilityGrade(response.readability_score),
			readabilityGrade: Math.round(response.readability_score),
			wordCount: response.word_count,
			readingTime: response.reading_time_minutes,
			titleScore: response.category_scores.title_score,
			metaScore: response.category_scores.meta_score,
			contentScore: response.category_scores.content_score,
			headingStructure: response.heading_structure,
			linksCount: {
				internal: response.links.internal_count,
				external: response.links.external_count
			},
			imagesWithoutAlt: response.images_without_alt
		};
	}

	// ═══════════════════════════════════════════════════════════════════════════
	// ANALYSIS WITH DEBOUNCE
	// ═══════════════════════════════════════════════════════════════════════════

	function debounceAnalysis(request: AnalysisRequest): Promise<AnalysisResult | null> {
		if (debounceTimer) {
			clearTimeout(debounceTimer);
		}

		if (resolveDebounce) {
			resolveDebounce(null);
		}

		return new Promise((resolve) => {
			resolveDebounce = resolve;
			debounceTimer = setTimeout(async () => {
				debounceTimer = null;
				resolveDebounce = null;
				resolve(await runAnalysis(request));
			}, DEBOUNCE_MS);
		});
	}

	/** Run SEO analysis with API + fallback */
	async function runAnalysis(request: AnalysisRequest): Promise<AnalysisResult> {
		const hash = generateCacheHash(request);

		// Check cache first
		if (isCacheValid(hash) && cachedResult) {
			request.onAnalysisComplete?.(cachedResult.analysis);
			return {
				analysis: cachedResult.analysis,
				apiError: null,
				usedFallback: false
			};
		}

		try {
			// Try API first
			const apiResponse = await callSeoApi(request);
			if (apiResponse) {
				const convertedAnalysis = convertApiResponse(apiResponse);
				setCache(hash, convertedAnalysis);
				request.onAnalysisComplete?.(convertedAnalysis);
				return {
					analysis: convertedAnalysis,
					apiError: null,
					usedFallback: false
				};
			}
		} catch (err) {
			console.warn('[SEOAnalyzer] Falling back to client-side analysis');

			const fallbackAnalysis = await runClientSideAnalysis(request, hash);
			request.onAnalysisComplete?.(fallbackAnalysis);
			return {
				analysis: fallbackAnalysis,
				apiError: err instanceof Error ? err.message : 'API error',
				usedFallback: true
			};
		}

		const fallbackAnalysis = await runClientSideAnalysis(request, hash);
		request.onAnalysisComplete?.(fallbackAnalysis);
		return {
			analysis: fallbackAnalysis,
			apiError: null,
			usedFallback: true
		};
	}

	/** Client-side analysis fallback */
	async function runClientSideAnalysis(
		request: AnalysisRequest,
		hash: string
	): Promise<SEOAnalysis> {
		// Small delay for UX
		await new Promise((resolve) => setTimeout(resolve, 150));

		const issues: SEOAnalysis['issues'] = [];
		const suggestions: string[] = [];
		let overallScore: number;

		// Extract plain text from content
		const plainText = stripHtml(request.content);
		const wordCount = countWords(plainText);
		const sentences = countSentences(plainText);

		// Title Analysis
		const titleScore = analyzeTitleSEO(request.title, request.focusKeyword, issues, suggestions);

		// Meta Description Analysis
		const metaScore = analyzeMetaSEO(
			request.metaDescription,
			request.focusKeyword,
			issues,
			suggestions
		);

		// Content Analysis
		const contentScore = analyzeContentSEO(
			plainText,
			wordCount,
			request.focusKeyword,
			issues,
			suggestions
		);

		// Readability Analysis
		const readabilityScore = analyzeReadability(
			plainText,
			sentences,
			wordCount,
			issues,
			suggestions
		);

		// Keyword Analysis
		const keywordScore = analyzeKeywords(
			plainText,
			request.title,
			request.metaDescription,
			request.focusKeyword,
			issues,
			suggestions
		);

		// Slug Analysis
		analyzeSlug(request.slug, request.focusKeyword, issues, suggestions);

		// Structure Analysis
		analyzeStructure(request.content, issues, suggestions);

		// Calculate overall score
		overallScore = Math.round(
			titleScore * 0.2 +
				metaScore * 0.15 +
				contentScore * 0.25 +
				readabilityScore * 0.2 +
				keywordScore * 0.2
		);

		// Ensure score is within bounds
		overallScore = Math.max(0, Math.min(100, overallScore));

		const grade = getGradeFromScore(overallScore);

		const result: SEOAnalysis = {
			score: overallScore,
			grade,
			issues,
			suggestions,
			wordCount,
			readingTime: Math.ceil(wordCount / 200),
			keywordDensity: request.focusKeyword
				? calculateKeywordDensity(plainText, request.focusKeyword)
				: 0,
			readabilityScore: getReadabilityGrade(readabilityScore),
			titleScore,
			metaScore,
			contentScore,
			readabilityGrade: readabilityScore
		};

		setCache(hash, result);
		return result;
	}

	// ═══════════════════════════════════════════════════════════════════════════
	// CLIENT-SIDE ANALYSIS HELPERS
	// ═══════════════════════════════════════════════════════════════════════════

	/** Strip HTML tags */
	function stripHtml(html: string): string {
		return html
			.replace(/<[^>]*>/g, ' ')
			.replace(/\s+/g, ' ')
			.trim();
	}

	/** Count words */
	function countWords(text: string): number {
		return text.split(/\s+/).filter((word) => word.length > 0).length;
	}

	/** Count sentences */
	function countSentences(text: string): number {
		return (text.match(/[.!?]+/g) || []).length || 1;
	}

	/** Calculate keyword density */
	function calculateKeywordDensity(text: string, keyword: string): number {
		if (!keyword) return 0;
		const words = countWords(text);
		const keywordRegex = new RegExp(keyword.toLowerCase(), 'gi');
		const matches = (text.toLowerCase().match(keywordRegex) || []).length;
		return words > 0 ? (matches / words) * 100 : 0;
	}

	/** Get grade from score */
	function getGradeFromScore(score: number): 'A' | 'B' | 'C' | 'D' | 'F' {
		if (score >= 90) return 'A';
		if (score >= 80) return 'B';
		if (score >= 70) return 'C';
		if (score >= 60) return 'D';
		return 'F';
	}

	/** Analyze title SEO */
	function analyzeTitleSEO(
		titleText: string,
		keyword: string,
		issues: SEOAnalysis['issues'],
		suggestions: string[]
	): number {
		let score = 100;
		const titleLength = titleText.length;

		if (titleLength === 0) {
			issues.push({ type: 'error', message: 'Page title is missing', category: 'title' });
			score -= 40;
		} else if (titleLength < 30) {
			issues.push({
				type: 'warning',
				message: `Title is too short (${titleLength} chars). Aim for 50-60 characters.`,
				category: 'title'
			});
			score -= 20;
		} else if (titleLength > 60) {
			issues.push({
				type: 'warning',
				message: `Title is too long (${titleLength} chars). Keep under 60 characters.`,
				category: 'title'
			});
			score -= 15;
		} else {
			issues.push({
				type: 'success',
				message: `Title length is optimal (${titleLength} chars)`,
				category: 'title'
			});
		}

		if (keyword && titleText.toLowerCase().includes(keyword.toLowerCase())) {
			issues.push({ type: 'success', message: 'Focus keyword found in title', category: 'title' });
		} else if (keyword) {
			issues.push({
				type: 'warning',
				message: 'Focus keyword not found in title',
				category: 'title'
			});
			suggestions.push('Add your focus keyword near the beginning of the title');
			score -= 15;
		}

		const powerWords = [
			'ultimate',
			'complete',
			'essential',
			'proven',
			'best',
			'top',
			'guide',
			'how to',
			'secrets',
			'tips'
		];
		const hasPowerWord = powerWords.some((word) => titleText.toLowerCase().includes(word));
		if (hasPowerWord) {
			issues.push({ type: 'success', message: 'Title contains power words', category: 'title' });
		} else {
			suggestions.push('Consider adding power words to make your title more compelling');
		}

		return Math.max(0, score);
	}

	/** Analyze meta description SEO */
	function analyzeMetaSEO(
		meta: string,
		keyword: string,
		issues: SEOAnalysis['issues'],
		suggestions: string[]
	): number {
		let score = 100;
		const metaLength = meta.length;

		if (metaLength === 0) {
			issues.push({ type: 'error', message: 'Meta description is missing', category: 'meta' });
			score -= 40;
		} else if (metaLength < 120) {
			issues.push({
				type: 'warning',
				message: `Meta description is too short (${metaLength} chars). Aim for 150-160 characters.`,
				category: 'meta'
			});
			score -= 20;
		} else if (metaLength > 160) {
			issues.push({
				type: 'warning',
				message: `Meta description is too long (${metaLength} chars). Keep under 160 characters.`,
				category: 'meta'
			});
			score -= 10;
		} else {
			issues.push({
				type: 'success',
				message: `Meta description length is optimal (${metaLength} chars)`,
				category: 'meta'
			});
		}

		if (keyword && meta.toLowerCase().includes(keyword.toLowerCase())) {
			issues.push({
				type: 'success',
				message: 'Focus keyword found in meta description',
				category: 'meta'
			});
		} else if (keyword) {
			issues.push({
				type: 'warning',
				message: 'Focus keyword not found in meta description',
				category: 'meta'
			});
			suggestions.push('Include your focus keyword in the meta description');
			score -= 15;
		}

		const ctaWords = ['learn', 'discover', 'find out', 'get', 'start', 'try', 'read', 'click'];
		const hasCTA = ctaWords.some((word) => meta.toLowerCase().includes(word));
		if (hasCTA) {
			issues.push({
				type: 'success',
				message: 'Meta description contains a call to action',
				category: 'meta'
			});
		} else {
			suggestions.push('Add a call to action in your meta description');
		}

		return Math.max(0, score);
	}

	/** Analyze content SEO */
	function analyzeContentSEO(
		text: string,
		wordCount: number,
		keyword: string,
		issues: SEOAnalysis['issues'],
		suggestions: string[]
	): number {
		let score = 100;

		if (wordCount < 300) {
			issues.push({
				type: 'error',
				message: `Content is too short (${wordCount} words). Aim for at least 1000 words.`,
				category: 'content'
			});
			score -= 30;
		} else if (wordCount < 1000) {
			issues.push({
				type: 'warning',
				message: `Content is relatively short (${wordCount} words). Consider expanding to 1500+ words.`,
				category: 'content'
			});
			score -= 15;
		} else if (wordCount >= 1500) {
			issues.push({
				type: 'success',
				message: `Excellent content length (${wordCount} words)`,
				category: 'content'
			});
		} else {
			issues.push({
				type: 'success',
				message: `Good content length (${wordCount} words)`,
				category: 'content'
			});
		}

		if (keyword) {
			const density = calculateKeywordDensity(text, keyword);
			if (density === 0) {
				issues.push({
					type: 'error',
					message: 'Focus keyword not found in content',
					category: 'content'
				});
				score -= 25;
			} else if (density < 0.5) {
				issues.push({
					type: 'warning',
					message: `Keyword density is low (${density.toFixed(1)}%). Aim for 1-2%.`,
					category: 'content'
				});
				score -= 10;
			} else if (density > 3) {
				issues.push({
					type: 'warning',
					message: `Keyword density is too high (${density.toFixed(1)}%). This may be seen as keyword stuffing.`,
					category: 'content'
				});
				score -= 15;
			} else {
				issues.push({
					type: 'success',
					message: `Good keyword density (${density.toFixed(1)}%)`,
					category: 'content'
				});
			}
		}

		const first100Words = text.split(/\s+/).slice(0, 100).join(' ').toLowerCase();
		if (keyword && first100Words.includes(keyword.toLowerCase())) {
			issues.push({
				type: 'success',
				message: 'Focus keyword appears in the first 100 words',
				category: 'content'
			});
		} else if (keyword) {
			issues.push({
				type: 'warning',
				message: 'Focus keyword does not appear in the first 100 words',
				category: 'content'
			});
			suggestions.push('Add your focus keyword within the first paragraph');
			score -= 10;
		}

		return Math.max(0, score);
	}

	/** Analyze readability */
	function analyzeReadability(
		text: string,
		sentences: number,
		wordCount: number,
		issues: SEOAnalysis['issues'],
		suggestions: string[]
	): number {
		let score = 100;
		const avgSentenceLength = sentences > 0 ? wordCount / sentences : 0;

		if (avgSentenceLength > 25) {
			issues.push({
				type: 'warning',
				message: `Sentences are too long on average (${avgSentenceLength.toFixed(0)} words). Aim for under 20.`,
				category: 'readability'
			});
			suggestions.push('Break up long sentences for better readability');
			score -= 15;
		} else if (avgSentenceLength > 20) {
			issues.push({
				type: 'info',
				message: `Average sentence length is slightly high (${avgSentenceLength.toFixed(0)} words)`,
				category: 'readability'
			});
			score -= 5;
		} else {
			issues.push({
				type: 'success',
				message: `Good average sentence length (${avgSentenceLength.toFixed(0)} words)`,
				category: 'readability'
			});
		}

		const passivePatterns = /\b(was|were|is|are|been|being)\s+\w+ed\b/gi;
		const passiveCount = (text.match(passivePatterns) || []).length;
		const passivePercentage = sentences > 0 ? (passiveCount / sentences) * 100 : 0;

		if (passivePercentage > 20) {
			issues.push({
				type: 'warning',
				message: `Too much passive voice detected (~${passivePercentage.toFixed(0)}%)`,
				category: 'readability'
			});
			suggestions.push('Use more active voice for engaging content');
			score -= 10;
		} else if (passivePercentage > 10) {
			issues.push({
				type: 'info',
				message: `Some passive voice detected (~${passivePercentage.toFixed(0)}%)`,
				category: 'readability'
			});
		} else {
			issues.push({
				type: 'success',
				message: 'Good use of active voice',
				category: 'readability'
			});
		}

		const transitionWords = [
			'however',
			'therefore',
			'furthermore',
			'additionally',
			'moreover',
			'consequently',
			'thus',
			'hence',
			'meanwhile',
			'nevertheless',
			'although',
			'because',
			'since',
			'while',
			'whereas'
		];
		const transitionCount = transitionWords.filter((word) =>
			text.toLowerCase().includes(word)
		).length;

		if (transitionCount < 3 && wordCount > 300) {
			issues.push({
				type: 'warning',
				message: 'Content lacks transition words',
				category: 'readability'
			});
			suggestions.push('Add transition words to improve content flow');
			score -= 10;
		} else {
			issues.push({
				type: 'success',
				message: 'Good use of transition words',
				category: 'readability'
			});
		}

		return Math.max(0, score);
	}

	/** Analyze keywords */
	function analyzeKeywords(
		text: string,
		_title: string,
		_meta: string,
		keyword: string,
		issues: SEOAnalysis['issues'],
		suggestions: string[]
	): number {
		let score = 100;

		if (!keyword) {
			issues.push({ type: 'warning', message: 'No focus keyword set', category: 'keyword' });
			suggestions.push('Set a focus keyword to optimize your content');
			return 50;
		}

		const keywordWords = keyword.toLowerCase().split(/\s+/);
		let variationsFound = 0;

		keywordWords.forEach((word) => {
			if (text.toLowerCase().includes(word)) {
				variationsFound++;
			}
		});

		if (variationsFound === keywordWords.length) {
			issues.push({
				type: 'success',
				message: 'All keyword variations found in content',
				category: 'keyword'
			});
		} else {
			issues.push({
				type: 'info',
				message: `${variationsFound}/${keywordWords.length} keyword variations found`,
				category: 'keyword'
			});
		}

		suggestions.push('Consider adding related keywords and synonyms (LSI keywords)');

		const hasKeywordInH2 = text.toLowerCase().includes(keyword.toLowerCase());
		if (!hasKeywordInH2) {
			suggestions.push('Add your focus keyword to at least one subheading (H2)');
			score -= 10;
		}

		return Math.max(0, score);
	}

	/** Analyze URL slug */
	function analyzeSlug(
		slugText: string,
		keyword: string,
		issues: SEOAnalysis['issues'],
		suggestions: string[]
	): void {
		if (!slugText) {
			issues.push({ type: 'info', message: 'URL slug not yet set', category: 'slug' });
			return;
		}

		if (slugText.length > 75) {
			issues.push({
				type: 'warning',
				message: 'URL slug is too long. Keep under 75 characters.',
				category: 'slug'
			});
		} else {
			issues.push({ type: 'success', message: 'URL slug length is good', category: 'slug' });
		}

		if (keyword && slugText.toLowerCase().includes(keyword.toLowerCase().replace(/\s+/g, '-'))) {
			issues.push({
				type: 'success',
				message: 'Focus keyword found in URL slug',
				category: 'slug'
			});
		} else if (keyword) {
			issues.push({
				type: 'warning',
				message: 'Focus keyword not found in URL slug',
				category: 'slug'
			});
			suggestions.push('Include your focus keyword in the URL slug');
		}

		const stopWords = ['a', 'an', 'the', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for'];
		const hasStopWords = stopWords.some((word) => slugText.split('-').includes(word));
		if (hasStopWords) {
			suggestions.push('Consider removing stop words from your URL slug');
		}
	}

	/** Analyze content structure */
	function analyzeStructure(
		html: string,
		issues: SEOAnalysis['issues'],
		suggestions: string[]
	): void {
		const h2Count = (html.match(/<h2[^>]*>/gi) || []).length;

		if (h2Count === 0) {
			issues.push({ type: 'warning', message: 'No H2 subheadings found', category: 'structure' });
			suggestions.push('Add H2 subheadings to improve content structure');
		} else if (h2Count < 3) {
			issues.push({
				type: 'info',
				message: `Only ${h2Count} H2 subheading(s) found`,
				category: 'structure'
			});
		} else {
			issues.push({
				type: 'success',
				message: `Good number of H2 subheadings (${h2Count})`,
				category: 'structure'
			});
		}

		const imgCount = (html.match(/<img[^>]*>/gi) || []).length;
		const altCount = (html.match(/<img[^>]*alt="[^"]+"/gi) || []).length;

		if (imgCount === 0) {
			issues.push({
				type: 'warning',
				message: 'No images found in content',
				category: 'structure'
			});
			suggestions.push('Add relevant images to make content more engaging');
		} else if (altCount < imgCount) {
			issues.push({
				type: 'warning',
				message: `${imgCount - altCount} image(s) missing alt text`,
				category: 'structure'
			});
			suggestions.push('Add descriptive alt text to all images');
		} else {
			issues.push({ type: 'success', message: 'All images have alt text', category: 'structure' });
		}

		const internalLinks = (html.match(/<a[^>]*href="\/[^"]*"/gi) || []).length;
		const externalLinks = (html.match(/<a[^>]*href="https?:\/\/[^"]*"/gi) || []).length;

		if (internalLinks === 0) {
			suggestions.push('Add internal links to other relevant content');
		} else {
			issues.push({
				type: 'success',
				message: `${internalLinks} internal link(s) found`,
				category: 'structure'
			});
		}

		if (externalLinks === 0) {
			suggestions.push('Consider adding external links to authoritative sources');
		} else {
			issues.push({
				type: 'success',
				message: `${externalLinks} external link(s) found`,
				category: 'structure'
			});
		}
	}

	/** Get readability grade label */
	function getReadabilityGrade(score: number): string {
		if (score >= 90) return 'Very Easy';
		if (score >= 80) return 'Easy';
		if (score >= 70) return 'Fairly Easy';
		if (score >= 60) return 'Standard';
		if (score >= 50) return 'Fairly Difficult';
		if (score >= 30) return 'Difficult';
		return 'Very Difficult';
	}

	/** Get score color */
	function getScoreColor(score: number): string {
		if (score >= 80) return '#10b981';
		if (score >= 60) return '#f59e0b';
		return '#ef4444';
	}

	/** Toggle category expansion */
	function toggleCategory(category: string): void {
		if (expandedCategories.has(category)) {
			expandedCategories.delete(category);
		} else {
			expandedCategories.add(category);
		}
		//  mutations are reactive - no reassignment needed
	}

	/** Get issues by category */
	function getIssuesByCategory(analysis: SEOAnalysis, category: string): SEOAnalysis['issues'] {
		return analysis.issues.filter((i) => i.category === category);
	}

	/** Get icon for issue type */
	function getIssueIcon(type: string): string {
		switch (type) {
			case 'error':
				return 'X';
			case 'warning':
				return '!';
			case 'success':
				return 'OK';
			case 'info':
				return 'i';
			default:
				return '-';
		}
	}
</script>

<div class="seo-analyzer">
	{#key analysisPromise}
		<svelte:boundary>
			{#snippet pending()}
				<div class="analyzing">
					<div class="spinner"></div>
					<span>Analyzing...</span>
				</div>
			{/snippet}
			{const result = $derived(await analysisPromise)}
			{#if result}
				{const analysis = $derived(result.analysis)}
				{const scoreColor = $derived(getScoreColor(analysis.score))}
				{const apiError = $derived(result.apiError)}
				{const usedFallback = $derived(result.usedFallback)}
				<!-- API Error Banner (non-blocking) -->
				{#if apiError && usedFallback}
					<div class="api-fallback-notice">
						<span class="notice-icon">i</span>
						<span>Using client-side analysis</span>
					</div>
				{/if}

				<!-- Overall Score -->
				<div class="score-section">
					<div class="score-circle" style:--score-color={scoreColor}>
						<svg aria-hidden="true" viewBox="0 0 100 100">
							<circle class="score-bg" cx="50" cy="50" r="45" />
							<circle
								class="score-progress"
								cx="50"
								cy="50"
								r="45"
								stroke-dasharray="{analysis.score * 2.83} 283"
								style:stroke={scoreColor}
							/>
						</svg>
						<div class="score-value">
							<span class="score-number">{analysis.score}</span>
							<span class="score-label">SEO Score</span>
							{#if analysis.grade}
								<span class="score-grade" style:color={scoreColor}>{analysis.grade}</span>
							{/if}
						</div>
					</div>
					<div class="score-summary">
						<div class="summary-item">
							<span class="summary-label">Words</span>
							<span class="summary-value">{analysis.wordCount}</span>
						</div>
						<div class="summary-item">
							<span class="summary-label">Reading Time</span>
							<span class="summary-value">{analysis.readingTime} min</span>
						</div>
						<div class="summary-item">
							<span class="summary-label">Readability</span>
							<span class="summary-value">{analysis.readabilityScore}</span>
						</div>
						{#if focusKeyword}
							<div class="summary-item">
								<span class="summary-label">Keyword Density</span>
								<span class="summary-value">{analysis.keywordDensity.toFixed(1)}%</span>
							</div>
						{/if}
					</div>
				</div>

				<!-- Analysis Categories -->
				<div class="categories">
					<!-- Title Analysis -->
					<div class="category">
						<button class="category-header" onclick={() => toggleCategory('title')}>
							<div class="category-info">
								<span class="category-name">Title</span>
								<span class="category-score" style:color={getScoreColor(analysis.titleScore || 0)}>
									{analysis.titleScore || 0}%
								</span>
							</div>
							<span class={['chevron', { expanded: expandedCategories.has('title') }]}>v</span>
						</button>
						{#if expandedCategories.has('title')}
							<div class="category-content">
								{#each getIssuesByCategory(analysis, 'title') as issue (issue.message)}
									<div class={['issue', issue.type]}>
										<span class="issue-icon">{getIssueIcon(issue.type)}</span>
										<span class="issue-message">{issue.message}</span>
									</div>
								{/each}
							</div>
						{/if}
					</div>

					<!-- Meta Description Analysis -->
					<div class="category">
						<button class="category-header" onclick={() => toggleCategory('meta')}>
							<div class="category-info">
								<span class="category-name">Meta Description</span>
								<span class="category-score" style:color={getScoreColor(analysis.metaScore || 0)}>
									{analysis.metaScore || 0}%
								</span>
							</div>
							<span class={['chevron', { expanded: expandedCategories.has('meta') }]}>v</span>
						</button>
						{#if expandedCategories.has('meta')}
							<div class="category-content">
								{#each getIssuesByCategory(analysis, 'meta') as issue (issue.message)}
									<div class={['issue', issue.type]}>
										<span class="issue-icon">{getIssueIcon(issue.type)}</span>
										<span class="issue-message">{issue.message}</span>
									</div>
								{/each}
							</div>
						{/if}
					</div>

					<!-- Content Analysis -->
					<div class="category">
						<button class="category-header" onclick={() => toggleCategory('content')}>
							<div class="category-info">
								<span class="category-name">Content</span>
								<span
									class="category-score"
									style:color={getScoreColor(analysis.contentScore || 0)}
								>
									{analysis.contentScore || 0}%
								</span>
							</div>
							<span class={['chevron', { expanded: expandedCategories.has('content') }]}>v</span>
						</button>
						{#if expandedCategories.has('content')}
							<div class="category-content">
								{#each getIssuesByCategory(analysis, 'content') as issue (issue.message)}
									<div class={['issue', issue.type]}>
										<span class="issue-icon">{getIssueIcon(issue.type)}</span>
										<span class="issue-message">{issue.message}</span>
									</div>
								{/each}
							</div>
						{/if}
					</div>

					<!-- Readability Analysis -->
					<div class="category">
						<button class="category-header" onclick={() => toggleCategory('readability')}>
							<div class="category-info">
								<span class="category-name">Readability</span>
								<span
									class="category-score"
									style:color={getScoreColor(analysis.readabilityGrade || 0)}
								>
									{analysis.readabilityGrade || 0}%
								</span>
							</div>
							<span class={['chevron', { expanded: expandedCategories.has('readability') }]}>
								v
							</span>
						</button>
						{#if expandedCategories.has('readability')}
							<div class="category-content">
								{#each getIssuesByCategory(analysis, 'readability') as issue (issue.message)}
									<div class={['issue', issue.type]}>
										<span class="issue-icon">{getIssueIcon(issue.type)}</span>
										<span class="issue-message">{issue.message}</span>
									</div>
								{/each}
							</div>
						{/if}
					</div>

					<!-- Keyword Analysis -->
					<div class="category">
						<button class="category-header" onclick={() => toggleCategory('keyword')}>
							<div class="category-info">
								<span class="category-name">Keywords</span>
							</div>
							<span class={['chevron', { expanded: expandedCategories.has('keyword') }]}>v</span>
						</button>
						{#if expandedCategories.has('keyword')}
							<div class="category-content">
								{#each getIssuesByCategory(analysis, 'keyword') as issue (issue.message)}
									<div class={['issue', issue.type]}>
										<span class="issue-icon">{getIssueIcon(issue.type)}</span>
										<span class="issue-message">{issue.message}</span>
									</div>
								{/each}
							</div>
						{/if}
					</div>

					<!-- Structure Analysis -->
					<div class="category">
						<button class="category-header" onclick={() => toggleCategory('structure')}>
							<div class="category-info">
								<span class="category-name">Structure</span>
							</div>
							<span class={['chevron', { expanded: expandedCategories.has('structure') }]}>v</span>
						</button>
						{#if expandedCategories.has('structure')}
							<div class="category-content">
								{#each getIssuesByCategory(analysis, 'structure') as issue (issue.message)}
									<div class={['issue', issue.type]}>
										<span class="issue-icon">{getIssueIcon(issue.type)}</span>
										<span class="issue-message">{issue.message}</span>
									</div>
								{/each}
							</div>
						{/if}
					</div>

					<!-- URL Slug Analysis -->
					{#if slug}
						<div class="category">
							<button class="category-header" onclick={() => toggleCategory('slug')}>
								<div class="category-info">
									<span class="category-name">URL Slug</span>
								</div>
								<span class={['chevron', { expanded: expandedCategories.has('slug') }]}>v</span>
							</button>
							{#if expandedCategories.has('slug')}
								<div class="category-content">
									{#each getIssuesByCategory(analysis, 'slug') as issue (issue.message)}
										<div class={['issue', issue.type]}>
											<span class="issue-icon">{getIssueIcon(issue.type)}</span>
											<span class="issue-message">{issue.message}</span>
										</div>
									{/each}
								</div>
							{/if}
						</div>
					{/if}
				</div>

				<!-- Suggestions -->
				{#if analysis.suggestions.length > 0}
					<div class="suggestions">
						<h4>Improvement Suggestions</h4>
						<ul>
							{#each analysis.suggestions as suggestion (suggestion)}
								<li>{suggestion}</li>
							{/each}
						</ul>
					</div>
				{/if}
			{:else}
				<div class="empty-state">
					<p>Start writing to see SEO analysis</p>
				</div>
			{/if}
		</svelte:boundary>
	{/key}
</div>

<style>
	.seo-analyzer {
		padding: 1rem;
	}

	.analyzing {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 0.75rem;
		padding: 2rem;
		color: var(--text-secondary, #6b7280);
	}

	.spinner {
		width: 20px;
		height: 20px;
		border: 2px solid var(--border-color, var(--border-default, #30363d));
		border-top-color: var(--primary, var(--primary-500, #e6b800));
		border-radius: 50%;
		animation: spin 0.8s linear infinite;
	}

	@keyframes spin {
		to {
			transform: rotate(360deg);
		}
	}

	.api-fallback-notice {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		padding: 0.5rem 0.75rem;
		margin-bottom: 1rem;
		background: var(--warning-soft, rgba(210, 153, 34, 0.15));
		border-radius: 0.375rem;
		font-size: 0.75rem;
		color: var(--warning-emphasis, #d29922);
	}

	.notice-icon {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 16px;
		height: 16px;
		background: #f59e0b;
		color: var(--text-primary, #f0f6fc);
		border-radius: 50%;
		font-size: 0.625rem;
		font-weight: bold;
	}

	.score-section {
		display: flex;
		gap: 1.5rem;
		margin-bottom: 1.5rem;
		padding-bottom: 1.5rem;
		border-bottom: 1px solid var(--border-color, var(--border-default, #30363d));
	}

	.score-circle {
		position: relative;
		width: 100px;
		height: 100px;
		flex-shrink: 0;
	}

	.score-circle svg {
		transform: rotate(-90deg);
	}

	.score-bg {
		fill: none;
		stroke: var(--border-color, #e5e7eb);
		stroke-width: 8;
	}

	.score-progress {
		fill: none;
		stroke-width: 8;
		stroke-linecap: round;
		transition: stroke-dasharray 0.5s ease;
	}

	.score-value {
		position: absolute;
		top: 50%;
		left: 50%;
		transform: translate(-50%, -50%);
		text-align: center;
	}

	.score-number {
		display: block;
		font-size: 1.5rem;
		font-weight: 700;
		color: var(--text-primary, #1f2937);
	}

	.score-label {
		display: block;
		font-size: 0.625rem;
		color: var(--text-secondary, #6b7280);
		text-transform: uppercase;
		letter-spacing: 0.05em;
	}

	.score-grade {
		display: block;
		font-size: 0.75rem;
		font-weight: 700;
		margin-top: 0.125rem;
	}

	.score-summary {
		flex: 1;
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 0.75rem;
	}

	.summary-item {
		display: flex;
		flex-direction: column;
	}

	.summary-label {
		font-size: 0.625rem;
		color: var(--text-secondary, #6b7280);
		text-transform: uppercase;
		letter-spacing: 0.05em;
	}

	.summary-value {
		font-size: 0.875rem;
		font-weight: 600;
		color: var(--text-primary, #1f2937);
	}

	.categories {
		display: flex;
		flex-direction: column;
		gap: 0.5rem;
	}

	.category {
		border: 1px solid var(--border-color, var(--border-default, #30363d));
		border-radius: 0.5rem;
		overflow: hidden;
	}

	.category-header {
		width: 100%;
		display: flex;
		justify-content: space-between;
		align-items: center;
		padding: 0.75rem 1rem;
		background: var(--bg-secondary, var(--bg-base, #0d1117));
		border: none;
		cursor: pointer;
		transition: background 0.2s;
	}

	.category-header:hover {
		background: var(--bg-hover, var(--bg-hover, #252b33));
	}

	.category-info {
		display: flex;
		align-items: center;
		gap: 0.75rem;
	}

	.category-name {
		font-size: 0.875rem;
		font-weight: 600;
		color: var(--text-primary, #1f2937);
	}

	.category-score {
		font-size: 0.75rem;
		font-weight: 600;
	}

	.chevron {
		font-size: 0.75rem;
		color: var(--text-secondary, #6b7280);
		transition: transform 0.2s;
	}

	.chevron.expanded {
		transform: rotate(180deg);
	}

	.category-content {
		padding: 0.75rem 1rem;
		border-top: 1px solid var(--border-color, var(--border-default, #30363d));
	}

	.issue {
		display: flex;
		align-items: flex-start;
		gap: 0.5rem;
		padding: 0.5rem 0;
		font-size: 0.8125rem;
	}

	.issue:not(:last-child) {
		border-bottom: 1px solid var(--border-color, var(--border-default, #30363d));
	}

	.issue-icon {
		flex-shrink: 0;
		width: 16px;
		height: 16px;
		display: flex;
		align-items: center;
		justify-content: center;
		border-radius: 50%;
		font-size: 0.5rem;
		font-weight: 700;
	}

	.issue.error .issue-icon {
		background: var(--error-soft, rgba(248, 81, 73, 0.15));
		color: var(--error-emphasis, #f85149);
	}

	.issue.warning .issue-icon {
		background: #fffbeb;
		color: var(--warning-emphasis, #d29922);
	}

	.issue.success .issue-icon {
		background: var(--success-soft, rgba(63, 185, 80, 0.15));
		color: var(--success-emphasis, #3fb950);
	}

	.issue.info .issue-icon {
		background: var(--info-soft, rgba(88, 166, 255, 0.15));
		color: var(--primary-500, #e6b800);
	}

	.issue-message {
		flex: 1;
		color: var(--text-secondary, #6b7280);
		line-height: 1.4;
	}

	.issue.error .issue-message {
		color: var(--error-emphasis, #f85149);
	}

	.issue.warning .issue-message {
		color: var(--warning-emphasis, #d29922);
	}

	.issue.success .issue-message {
		color: var(--success-emphasis, #3fb950);
	}

	.suggestions {
		margin-top: 1.5rem;
		padding: 1rem;
		background: var(--info-soft, rgba(88, 166, 255, 0.15));
		border-radius: 0.5rem;
	}

	.suggestions h4 {
		margin: 0 0 0.75rem;
		font-size: 0.875rem;
		font-weight: 600;
		color: var(--info-emphasis, #58a6ff);
	}

	.suggestions ul {
		margin: 0;
		padding-left: 1.25rem;
	}

	.suggestions li {
		font-size: 0.8125rem;
		color: var(--info-emphasis, #58a6ff);
		line-height: 1.5;
		margin-bottom: 0.375rem;
	}

	.suggestions li:last-child {
		margin-bottom: 0;
	}

	.empty-state {
		padding: 2rem;
		text-align: center;
		color: var(--text-tertiary, #9ca3af);
		font-size: 0.875rem;
	}
</style>
