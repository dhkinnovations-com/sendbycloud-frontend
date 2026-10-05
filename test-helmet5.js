import { HelmetData } from 'react-helmet-async';
import { buildOgImageTags } from './blogPrerenderHtml.js'; // I'll put shared stuff here

const helmetData = new HelmetData({});
const { helmet } = helmetData.context;

console.log(helmet.title.toString());
