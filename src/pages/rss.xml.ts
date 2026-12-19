import rss from '@astrojs/rss';
import type { APIRoute } from 'astro';
import { site } from '../site';
import { getPostUrl, getPublishedPosts } from '../utils/blog';

export const GET: APIRoute = async (context) => {
  const posts = await getPublishedPosts();
  return rss({
    title: site.name,
    description: site.description,
    site: context.site ?? site.url,
    items: posts.map((post) => ({
      title: post.data.title,
      pubDate: post.data.date,
      description: post.data.description,
      link: getPostUrl(post),
      categories: post.data.tags,
    })),
    customData: `<language>zh-cn</language><copyright>Copyright ${new Date().getFullYear()} ${site.author}</copyright>`,
  });
};
