const fs = require('fs');

const htmlContent = fs.readFileSync('sendbycloud-about-final (1).html', 'utf8');

// Extract CSS
const cssMatch = htmlContent.match(/<style>([\s\S]*?)<\/style>/);
if (cssMatch) {
  let css = cssMatch[1];
  
  // Clean up global styles
  css = css.replace(/\*, \*\:\:before, \*\:\:after \{[^}]+\}/, '');
  css = css.replace(/html \{[^}]+\}/, '');
  css = css.replace(/body \{/g, '.about-page-wrapper {');
  
  // Wrap all other styles in .about-page-wrapper if necessary, or let them be since they have specific classes
  // But to avoid global pollution, let's keep them as is since classes are specific (e.g. .hero, .wrap, .sec-h2)
  
  fs.writeFileSync('src/features/info/pages/About.css', css);
}

// Extract Body
let bodyMatch = htmlContent.match(/<body>([\s\S]*?)<\/body>/);
let body = bodyMatch[1];

// Remove <nav> and <footer>
body = body.replace(/<nav[\s\S]*?<\/nav>/g, '');
body = body.replace(/<footer[\s\S]*?<\/footer>/g, '');
body = body.replace(/<!--[\s\S]*?-->/g, '');

// Convert to JSX
body = body.replace(/class=/g, 'className=');
body = body.replace(/style="margin-top:3rem;"/g, "style={{ marginTop: '3rem' }}");
body = body.replace(/style="margin-top:2.5rem;"/g, "style={{ marginTop: '2.5rem' }}");
body = body.replace(/<br>/g, '<br />');

// Convert SVG attributes
body = body.replace(/stroke-width/g, 'strokeWidth');
body = body.replace(/stroke-linecap/g, 'strokeLinecap');
body = body.replace(/stroke-linejoin/g, 'strokeLinejoin');

// Fix closing tags for input/img if any (there are none in this specific HTML)

body = body.trim();

const jsx = `import React, { useEffect } from 'react';
import Footer from '../../../shared/components/Footer';
import { Link } from 'react-router-dom';
import './About.css';

const About = () => {
    useEffect(() => {
        window.scrollTo(0, 0);
    }, []);

    return (
        <div className="about-page-wrapper">
            ${body}
            
            <Footer />
        </div>
    );
};

export default About;
`;

fs.writeFileSync('src/features/info/pages/About.jsx', jsx);
console.log('Done converting HTML to JSX');
