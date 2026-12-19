export const site = {
  name: '到梦site',
  shortName: '到梦',
  author: '苏立浩',
  description: '记录 Web 开发、阅读与日常生活。愿每一次书写，都让模糊的想法变得清晰。',
  url: 'https://daomengsite.pages.dev',
  email: 'slh1464269762@gmail.com',
  github: 'https://github.com/slh1464269762-collab',
  location: '中国 · 郑州',
  nav: [
    { label: '首页', href: '/' },
    { label: '文章', href: '/blog/' },
    { label: '标签', href: '/tags/' },
    { label: '关于', href: '/about/' },
  ],
} as const;

export const socials = [
  { label: 'GitHub', href: site.github, icon: 'github' },
  { label: '邮件', href: `mailto:${site.email}`, icon: 'mail' },
  { label: 'RSS', href: '/rss.xml', icon: 'rss' },
] as const;
