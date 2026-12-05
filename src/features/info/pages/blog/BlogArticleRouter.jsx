import React from 'react';
import { useParams } from 'react-router-dom';
import BlogArticleFilesTooLarge from './BlogArticleFilesTooLarge';
import BlogArticleLargeVideos from './BlogArticleLargeVideos';
import BlogArticlePhoneToLaptop from './BlogArticlePhoneToLaptop';
import BlogArticleSendbycloudVsWetransfer from './BlogArticleSendbycloudVsWetransfer';
import BlogArticleSendbycloudVsVimeo from './BlogArticleSendbycloudVsVimeo';
import BlogArticleDynamic from './BlogArticleDynamic';

const ARTICLE_COMPONENTS = {
  'sendbycloud-vs-vimeo': BlogArticleSendbycloudVsVimeo,
  'sendbycloud-vs-wetransfer': BlogArticleSendbycloudVsWetransfer,
  'how-to-send-files-from-phone-to-laptop': BlogArticlePhoneToLaptop,
  'how-to-send-files-too-large-for-email': BlogArticleFilesTooLarge,
  'how-to-send-large-videos-without-losing-quality': BlogArticleLargeVideos,
};

const BlogArticleRouter = () => {
  const { slug } = useParams();
  const StaticArticle = ARTICLE_COMPONENTS[slug];
  if (StaticArticle) {
    return <StaticArticle />;
  }

  return <BlogArticleDynamic slug={slug} />;
};

export default BlogArticleRouter;
