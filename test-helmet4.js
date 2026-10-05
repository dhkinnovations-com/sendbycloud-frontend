import React from 'react';
import { renderToString } from 'react-dom/server';
import { HelmetProvider, Helmet, HelmetData } from 'react-helmet-async';

const helmetData = new HelmetData({});

renderToString(
  React.createElement(
    HelmetProvider,
    { context: helmetData.context },
    React.createElement(
      Helmet,
      null,
      React.createElement('title', null, 'My Title')
    )
  )
);

console.log(helmetData.context.helmet.title.toString());
