import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import PrerenderAwareHelmet from '../../../../shared/components/PrerenderAwareHelmet';
import Footer from '../../../../shared/components/Footer';

const AuthorSendByCloudTeam = () => {
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-zinc-950 text-slate-900 dark:text-zinc-100 font-sans selection:bg-[var(--sbc-primary-600)]/30 overflow-x-hidden pt-24 flex flex-col">
      <PrerenderAwareHelmet canonical="https://www.sendbycloud.com/authors/sendbycloud-team">
        <title>SendByCloud Team | SendByCloud Authors</title>
        <meta name="description" content="The SendByCloud Team publishes practical guidance about sending large files, delivering creative work, and protecting delivery links." />
        <link rel="canonical" href="https://www.sendbycloud.com/authors/sendbycloud-team" />
        <meta name="robots" content="index, follow" />
        <script type="application/ld+json">
          {JSON.stringify({
            "@context": "https://schema.org",
            "@type": "ProfilePage",
            "@id": "https://www.sendbycloud.com/authors/sendbycloud-team#profile",
            "url": "https://www.sendbycloud.com/authors/sendbycloud-team",
            "name": "SendByCloud Team",
            "mainEntity": {
              "@type": "Organization",
              "@id": "https://www.sendbycloud.com/#organization",
              "name": "SendByCloud",
              "url": "https://www.sendbycloud.com/"
            }
          })}
        </script>
      </PrerenderAwareHelmet>

      <main className="relative z-10 flex-grow w-full max-w-4xl mx-auto px-5 py-20 md:py-32 flex flex-col items-center text-center">
        <h1 className="text-4xl md:text-6xl font-bold tracking-tight text-slate-900 dark:text-white mb-6">
          SendByCloud Team
        </h1>
        <p className="text-lg text-slate-600 dark:text-zinc-400 max-w-2xl leading-relaxed mb-8">
          The SendByCloud Team publishes practical guidance about sending large files, delivering creative work, protecting delivery links and helping recipients preview supported files before downloading.
        </p>
        <div className="flex gap-6 justify-center">
          <Link to="/blog" className="text-[#2e3d8e] dark:text-blue-400 font-bold hover:underline underline-offset-4">
            Read our Blog
          </Link>
          <Link to="/about" className="text-[#2e3d8e] dark:text-blue-400 font-bold hover:underline underline-offset-4">
            About Us
          </Link>
        </div>
      </main>

      <Footer />
    </div>
  );
};

export default AuthorSendByCloudTeam;
