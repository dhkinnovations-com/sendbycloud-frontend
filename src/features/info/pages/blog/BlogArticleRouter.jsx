import React from 'react';
import { useParams } from 'react-router-dom';
import NotFound from '../../../../shared/pages/NotFound';
import BlogArticleFilesTooLarge from './BlogArticleFilesTooLarge';
import BlogArticleLargeVideos from './BlogArticleLargeVideos';
import BlogArticlePhoneToLaptop from './BlogArticlePhoneToLaptop';
import BlogArticleSendbycloudVsWetransfer from './BlogArticleSendbycloudVsWetransfer';
import BlogArticleSendbycloudVsVimeo from './BlogArticleSendbycloudVsVimeo';

const ARTICLE_COMPONENTS = {
  'sendbycloud-vs-vimeo': BlogArticleSendbycloudVsVimeo,
  'sendbycloud-vs-wetransfer': BlogArticleSendbycloudVsWetransfer,
  'how-to-send-files-from-phone-to-laptop': BlogArticlePhoneToLaptop,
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
