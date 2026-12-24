/**
 * Work history.
 *
 * Format:
 *   - title
 *   - location
 *   - period
 *   - kind
 *   - summary
 */

export interface Job {
	title: string;
	location: string;
	city?: string;
	period?: string;
	kind?: 'Work' | 'Coursework' | 'Commission';
	summary?: string;
}

export const jobs: Job[] = [
	{
		title: 'Web App Developer',
		location: 'Tansen Izakaya',
		city: 'Edmonton, Canada',
		period: 'Jul 2026 - Sep 2026',
		kind: 'Commission',
	},
	{
		title: 'UX Designer',
		location: 'Sun Karya Indonesia',
		city: 'Jakarta, Indonesia',
		period: 'May 2025 – May 2026',
	},
	{
		title: 'Web Developer',
		location: 'Rajawali Parama Konstruksi',
		city: 'Jakarta, Indonesia',
		period: 'Mar 2024 – Mar 2025',
	},
	{
		title: 'Finance Director',
		location: 'BYNAMIC Fest',
		city: 'Jakarta, Indonesia',
		period: 'Sep 2022 – Feb 2023',
	},
	{
		title: 'Creative Director',
		location: 'BINUS Orchestra',
		city: 'Jakarta, Indonesia',
		period: 'Jul 2020 – Apr 2022',
	},
	{
		title: 'Website Development (CMPUT 404)',
		location: 'University of Alberta',
		city: 'Edmonton, Canada',
		period: 'Jan 2026 – Apr 2026',
		kind: 'Coursework',
	},
	{
		title: 'Android App Development (CMPUT 301)',
		location: 'University of Alberta',
		city: 'Edmonton, Canada',
		period: 'Sep 2025 – Dec 2025',
		kind: 'Coursework',
	}
];
