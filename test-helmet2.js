import React from 'react';
import { renderToString } from 'react-dom/server';
import { Helmet, HelmetProvider } from 'react-helmet-async';

const helmetContext = {};

renderToString(
  React.createElement(
    HelmetProvider,
    { context: helmetContext },
    React.createElement(
      Helmet,
      null,
      React.createElement('title', null, 'My Title'),
      React.createElement('meta', { name: 'description', content: 'My Description' })
    )
  )
);

const { helmet } = helmetContext;

console.log('TITLE:', helmet.title.toString());
console.log('META:', helmet.meta.toString());
