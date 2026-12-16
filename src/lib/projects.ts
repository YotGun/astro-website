import { projects } from '../data/projects';

export const projectsPerPage = 6;
export const pageCount = Math.ceil(projects.length / projectsPerPage);

export function projectListUrl(page: number) {
	return page === 1 ? '/#projects' : `/projects/page/${page}/`;
}
