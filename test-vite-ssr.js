import { createServer } from 'vite';

async function testSsr() {
  const vite = await createServer({
    server: { middlewareMode: true },
    appType: 'custom'
  });

  try {
    const { blogIndexArticles } = await vite.ssrLoadModule('./src/features/info/pages/blog/blogShared.js');
    console.log('Successfully loaded module via Vite SSR:', blogIndexArticles.length, 'articles');
  } catch (e) {
    console.error(e);
  }
  
  await vite.close();
}

testSsr();
