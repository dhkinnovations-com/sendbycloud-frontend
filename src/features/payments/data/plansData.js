/* eslint-disable */
export const PLANS_DATA = [
    {
        id: 'free',
        name: 'Free',
        badge: 'Free Forever',
        tagline: 'Essential file delivery with high speed and clean previews.',
        storage: '30 GB',
        storageDetail: 'Account Storage',
        transferLimit: '10 GB per transfer',
        priceMonthly: 0,
        priceYearly: 0,
        popular: false,
        buttonText: 'Current Plan',
        buttonVariant: 'outline',
        features: [
            { text: '30 GB account storage quota', included: true },
            { text: 'Up to 10 GB per single transfer', included: true },
            { text: '7-day link expiration', included: true },
            { text: 'Standard upload & download speeds', included: true },
            { text: 'Browser media preview (Audio, Video, PDF)', included: true },
            { text: 'Password-protected transfers', included: true },
            { text: 'Email & link delivery modes', included: true },
            { text: 'Custom link expiry control', included: false },
            { text: 'Custom brand background wallpapers', included: false },
            { text: 'One-time self-destruct downloads', included: false },
            { text: 'Team seats & sub-user management', included: false },
        ]
    },
    {
        id: 'pro',
        name: 'Pro',
        badge: 'Most Popular',
        tagline: 'Ideal for freelance creators, videographers & power users.',
        storage: '1 TB',
        storageDetail: 'High-speed NVMe Storage',
        transferLimit: '50 GB per transfer',
        priceMonthly: 12,
        priceYearly: 10, // billed $120/year
        popular: true,
        buttonText: 'Upgrade to Pro',
        buttonVariant: 'primary',
        features: [
            { text: '1 TB (1,000 GB) ultra-fast storage', included: true },
            { text: 'Up to 50 GB per single transfer', included: true },
            { text: 'Custom expiry up to 90 days', included: true },
            { text: 'Blazing multi-thread priority speeds', included: true },
            { text: 'Full 4K video & lossless audio preview', included: true },
            { text: 'One-time self-destruct download links', included: true },
            { text: 'Custom transfer page branding & wallpapers', included: true },
            { text: 'Advanced transfer stats & download tracking', included: true },
            { text: 'Paywall / sell files with 0% platform fee', included: true },
            { text: 'Priority email & chat support', included: true },
            { text: 'Multi-seat team workspace', included: false },
        ]
    },
    {
        id: 'business',
        name: 'Business',
        badge: 'Best for Studios',
        tagline: 'Designed for production agencies, media teams & studios.',
        storage: '5 TB',
        storageDetail: 'Dedicated Enterprise Cloud',
        transferLimit: '200 GB per transfer',
        priceMonthly: 39,
        priceYearly: 32, // billed $384/year
        popular: false,
        buttonText: 'Get Business',
        buttonVariant: 'primary',
        features: [
            { text: '5 TB (5,000 GB) high-availability storage', included: true },
            { text: 'Up to 200 GB per single transfer', included: true },
            { text: 'Unlimited link expiration duration', included: true },
            { text: 'Up to 5 team member sub-accounts included', included: true },
            { text: 'Custom domain & full white-label links', included: true },
            { text: 'Centralized admin controls & audit logs', included: true },
            { text: 'Full media player preview suite with timecode', included: true },
            { text: 'Password, OTP & restricted recipient security', included: true },
            { text: 'Team shared folders & transfer history', included: true },
            { text: 'Priority 24/7 dedicated support agent', included: true },
            { text: 'Custom SLA & API integrations', included: false },
        ]
    },
    {
        id: 'enterprise',
        name: 'Enterprise',
        badge: 'Custom Scale',
        tagline: 'Custom limits, dedicated infrastructure & full enterprise SLA.',
        storage: 'Custom / Unlimited',
        storageDetail: 'Dedicated S3/Multi-Cloud Cluster',
        transferLimit: 'Unlimited per transfer',
        priceMonthly: null, // Contact Sales
        priceYearly: null,
        popular: false,
        buttonText: 'Contact Sales',
        buttonVariant: 'outline',
        features: [
            { text: 'Custom storage quotas (10 TB - 100 TB+)', included: true },
            { text: 'Unlimited file transfer sizes & bandwidth', included: true },
            { text: 'Unlimited team seats & role-based permissions', included: true },
            { text: 'Bring Your Own Storage (S3, Cloudflare, GCS)', included: true },
            { text: 'Full API access & webhook automation', included: true },
            { text: 'Custom Single Sign-On (SAML / Okta / Azure AD)', included: true },
            { text: '99.99% Uptime SLA guarantee', included: true },
            { text: 'Dedicated Account Manager & onboarding', included: true },
            { text: 'Custom billing, invoicing & wire transfers', included: true },
            { text: 'Enterprise compliance & security review', included: true },
            { text: '24/7 Phone, Slack & emergency support', included: true },
        ]
    }
];

export const FAQ_DATA = [
    {
        q: "Can I cancel or change my plan anytime?",
        a: "Yes, you can upgrade, downgrade, or cancel your subscription at any time directly from your account settings. If you cancel, you will maintain access until the end of your billing cycle."
    },
    {
        q: "What payment methods do you accept?",
        a: "We accept all major credit and debit cards (Visa, Mastercard, American Express), PayPal, and Google Pay. For Enterprise plans, invoice and wire transfers are also supported."
    },
    {
        q: "What happens when my files expire on the Free plan?",
        a: "On the Free plan, files automatically expire after 7 days to free up capacity. Upgrading to Pro or Business allows you to set custom expiry times or keep delivery links active indefinitely."
    },
    {
        q: "Is there any bandwidth limit for recipients downloading my files?",
        a: "No! Your recipients do not need an account to download, and we never impose download speed penalties or bandwidth surcharges on recipient downloads."
    },
    {
        q: "Do you offer discounts for annual billing?",
        a: "Yes! Choosing annual billing saves you over 20% compared to paying month-to-month on our Pro and Business plans."
    }
];
