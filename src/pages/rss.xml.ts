import rss from '@astrojs/rss';
import type { APIContext } from 'astro';
import { SITE_TITLE } from '../consts';
import { getReviews } from '../lib/reviews';

export function GET(context: APIContext) {
	return rss({
		title: `${SITE_TITLE} | Reviews`,
		description: "Reviews of keyboards, mice, audio gear and anything else I've used.",
		site: context.site!,
		items: getReviews().map((review) => ({
			title: review.title,
			link: `/reviews/${review.slug}/`,
			pubDate: new Date(review.date),
			description: review.description,
			categories: [review.category],
		})),
		customData: '<language>en</language>',
	});
}
