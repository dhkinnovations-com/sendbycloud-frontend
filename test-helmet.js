import React from 'react';
import { renderToString } from 'react-dom/server';
import { Helmet, HelmetProvider } from 'react-helmet-async';
const helmetContext = {};
renderToString(
  React.createElement(HelmetProvider, { context: helmetContext },
    React.createElement(Helmet, null, 
      React.createElement('title', null, 'Test Title')
    )
  )
);
console.log("TITLE:");
console.log(helmetContext.helmet.title.toString());
