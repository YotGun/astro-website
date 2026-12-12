/**
 * Work history shown in the home page's #experience section (all displayed at once).
 *
 * To add or edit a job, update the `jobs` list below (newest first):
 *   - title:    your job title / role
 *   - location: workplace and/or city (e.g. "University of Alberta — Edmonton, Canada")
 *   - period:   optional date range shown on the right (e.g. "May 2025 – Sep 2025")
 *   - kind:     optional label, e.g. 'Coursework' for university course projects
 *   - summary:  optional one line on what you did
 */

export interface Job {
	title: string;
	location: string;
	period?: string;
	kind?: 'Work' | 'Coursework';
	summary?: string;
}

export const jobs: Job[] = [
	{
		title: 'Website Development (CMPUT 404)',
		location: 'University of Alberta — Edmonton, Canada',
		period: 'Jan 2026 – Apr 2026',
		kind: 'Coursework',
	},
	{
		title: 'Android App Development (CMPUT 301)',
		location: 'University of Alberta — Edmonton, Canada',
		period: 'Sep 2025 – Dec 2025',
		kind: 'Coursework',
		summary: 'Built Evently, a lottery-based event sign-up app for Android, in a team of six.',
	},
	{
		title: 'Team Coordinator',
		location: 'Sun Karya Indonesia — Jakarta, Indonesia',
		period: 'May 2025 – Sep 2025',
	},
	{
		title: 'E-Commerce Web Developer',
		location: 'Rajawali Parama Konstruksi — Jakarta, Indonesia',
		period: 'Mar 2024 – Mar 2025',
	},
	{
		title: 'Fundraising Manager',
		location: 'BYNAMIC Fest — Jakarta, Indonesia',
		period: 'Sep 2022 – Feb 2023',
	},
	{
		title: 'Video Editor',
		location: 'Orchestra Club BINUS School Serpong — Jakarta, Indonesia',
		period: 'Jul 2020 – Apr 2022',
	},
];
