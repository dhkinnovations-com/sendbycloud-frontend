import React from 'react';
import { renderToString } from 'react-dom/server';
import { Helmet, HelmetProvider, HelmetData } from 'react-helmet-async';

const helmetData = new HelmetData({});

const App = () => React.createElement(
  HelmetProvider,
  { context: helmetData.context },
  React.createElement(
    Helmet,
    null,
    React.createElement('title', null, 'My Title'),
    React.createElement('meta', { name: 'description', content: 'Desc' })
  )
);

const html = renderToString(React.createElement(App));
const { helmet } = helmetData.context;

console.log('HTML:', html);
console.log('Title:', helmet.title.toString());
console.log('Meta:', helmet.meta.toString());
