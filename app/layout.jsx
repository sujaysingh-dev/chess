
import "./globals.css";
import { SITE_URL, TITLE, DESCRIPTION } from "../lib/site";

export const metadata = {
  metadataBase: new URL(SITE_URL),

  title: TITLE,
  description: DESCRIPTION,

  applicationName: "iiaaya Chess",

  keywords: [
    // Chess keywords
    "play chess online",
    "free online chess",
    "online chess game",
    "chess with friends",
    "chess vs computer",
    "multiplayer chess",
    "chess game no sign up",
    "private chess room",
    "two player chess",
    "chess practice online",
    "online chess India",
    "free chess game",
    "online chess multiplayer",
    "play chess with friends online",
    "chess game for beginners",
    "chess strategy practice",
    "browser chess game",
    "real time chess",

    // Brand keywords
    "iiaaya",
    "iiaaya chess",
    "iiaaya tech lab",
    "iiaaya game lab",

    // Location keywords
    "chess game Patna",
    "chess Bihar",
    "online chess India",
    "software company in Patna",
    "software company in Bihar",
    "web development company Patna",
  ],

  authors: [
    {
      name: "iiaaya tech lab",
      url: SITE_URL,
    },
  ],

  creator: "iiaaya tech lab",
  publisher: "iiaaya tech lab",

  category: "Games",

  alternates: {
    canonical: "/",
  },

  robots: {
    index: true,
    follow: true,
    nocache: false,
    googleBot: {
      index: true,
      follow: true,
      noimageindex: false,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },

  openGraph: {
    title: TITLE,
    description: DESCRIPTION,
    url: "/",
    siteName: "iiaaya Chess",
    locale: "en_IN",
    type: "website",
    images: [
      {
        url: "/og-image.png",
        width: 1200,
        height: 630,
        alt: "iiaaya Chess - Play Chess Online",
      },
    ],
  },

  twitter: {
    card: "summary_large_image",
    title: TITLE,
    description: DESCRIPTION,
    images: ["/og-image.png"],
    creator: "@iiaaya",
  },

  // Add verification codes when available
  verification: {
    // google: "YOUR_GOOGLE_VERIFICATION_CODE",
    // other: {
    //   "msvalidate.01": "YOUR_BING_VERIFICATION_CODE",
    // },
  },

  other: {
    "language": "English",
    "geo.region": "IN-BR",
    "geo.placename": "Patna, Bihar",
    "content-language": "en-IN",
  },
};

export const viewport = {
  themeColor: "#101827",
  width: "device-width",
  initialScale: 1,
};

const company = {
  "@type": "Organization",
  name: "iiaaya tech lab",
  description: "Software company in Patna, Bihar",
  address: {
    "@type": "PostalAddress",
    addressLocality: "Patna",
    addressRegion: "Bihar",
    addressCountry: "IN",
  },
};

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "WebApplication",
  name: "iiaaya Chess",
  url: SITE_URL,
  description: DESCRIPTION,
  applicationCategory: "GameApplication",
  operatingSystem: "Any",
  offers: {
    "@type": "Offer",
    price: "0",
    priceCurrency: "INR",
  },
  publisher: company,
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(jsonLd),
          }}
        />
        {children}
      </body>
    </html>
  );
}
