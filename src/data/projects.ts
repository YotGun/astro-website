/**
 * Projects shown in the home page's #projects showcase.
 *
 * To add a project, append an object to `projects` below:
 *   - id:         short unique slug (letters, numbers, hyphens)
 *   - title:      shown in the selector tab and as the project heading
 *   - paragraphs: array of description paragraphs
 *   - media:      demo video or screenshot (put files in public/videos/ or public/images/)
 *   - tags:       short list of the main tech used, shown as chips
 *   - github:     optional GitHub repository URL (renders a GitHub button with icon).
 *                 Leave it out and the card says the code is private.
 *   - links:      optional extra { label, href } buttons (e.g. live demo, docs)
 */

export interface ProjectMedia {
	type: 'video' | 'image';
	src: string;
	width: number;
	height: number;
	alt?: string;
	/** Optional still image shown before a video starts (put it in public/videos/). */
	poster?: string;
}

export interface ProjectLink {
	label: string;
	href: string;
}

export interface Project {
	id: string;
	title: string;
	paragraphs: string[];
	media: ProjectMedia;
	tags: string[];
	github?: string;
	links?: ProjectLink[];
}

export const projects: Project[] = [
	{
		id: 'personal-vault',
		title: 'Personal Vault',
		paragraphs: [
			"One of my personal projects is a private, webapp (the App login link in the footer) that I built to write and store my notes, files, images, and lecture videos in one place. Before this, I relied on Obsidian but syncing them across devices was a pain if I did not want to pay a subscription fee. Building this on the web meant that I can always have my notes ready whether I'm on macOS or Windows.",
			"The application is built with Astro and Cloudflare Workers, with Cloudflare D1 used for storing notes and R2 used for file storage. The webapp is actually very simple, anyone can basically clone the repo without much tinkering since Cloudflare Access handles the privacy stuff. All you need is your own domain and the Cloudflare free tier is completely sufficient for individual work. I was initially planning on making it publicly accessible but the amount of worker calls would've ended up costing me money.",
			"To be completely honest, I'm not a very creative person in terms of UI work so I let Cursor polish the front end to make it look pretty lol.",
		],
		tags: ['Astro', 'Cloudflare Workers', 'D1', 'R2', 'Cloudflare Access'],
		media: {
			type: 'video',
			src: '/videos/appdemo.mp4',
			poster: '/videos/appdemo-poster.webp',
			width: 1920,
			height: 1080,
		},
		// github: 'https://github.com/YotGun/your-repo',
	},
	{
		id: 'evently',
		title: 'Evently',
		paragraphs: [
			'Evently is a group project we worked on to develop an Android app for managing events through a lottery-based registration system. The idea was to solve a common problem with popular events when more people want to attend than there are available spots. My team consisted of 6 people and I mainly worked on the event functionality, like creating or signing up for events, drawing winners, etc.',
			'The application was developed for Android using Java and Material Design, with Firebase used for authentication and backend functionality. The project implemented features such as Google Sign-In (which was extremely buggy for some reason), Google Maps integration, QR-code-based event access, and Firebase Cloud Functions.',
			'This project was definitely a fun one since the TA acted as the client and we had to fulfill their expectations. Our project was also praised as being the most technical and feature complete, with us going the extra mile to make sure everything needs proper authentication.',
		],
		tags: ['Java', 'Android', 'Material Design', 'Firebase', 'Google Maps'],
		media: {
			type: 'video',
			src: '/videos/eventlydemo.mp4',
			poster: '/videos/eventlydemo-poster.webp',
			width: 1280,
			height: 720,
		},
		// github: 'https://github.com/YotGun/your-repo',
	},
];
