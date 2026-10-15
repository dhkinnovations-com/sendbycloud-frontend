import React from 'react';
import { useParams } from 'react-router-dom';
import NotFound from '../../../../shared/pages/NotFound';
import BlogArticleFilesTooLarge from './BlogArticleFilesTooLarge';
import BlogArticleLargeVideos from './BlogArticleLargeVideos';

const ARTICLE_COMPONENTS = {
  'how-to-send-files-too-large-for-email': BlogArticleFilesTooLarge,
  'how-to-send-large-videos-without-losing-quality': BlogArticleLargeVideos,
};

const BlogArticleRouter = () => {
  const { slug } = useParams();
  const Article = ARTICLE_COMPONENTS[slug];

  if (!Article) {
    return <NotFound />;
  }

  return <Article />;
};

export default BlogArticleRouter;
