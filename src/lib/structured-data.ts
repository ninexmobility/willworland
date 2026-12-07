import { site } from "~/data/site";
import { resume } from "~/data/resume";
import { socials } from "~/data/socials";

// schema.org JSON-LD builders. Rendered by BaseLayout via its `jsonLd` prop.

const abs = (path: string) => new URL(path, site.url).toString();

export const personId = `${site.url}/#person`;

export function personSchema() {
  return {
    "@context": "https://schema.org",
    "@type": "Person",
    "@id": personId,
    name: resume.name,
    url: abs("/"),
    image: abs("/will.jpg"),
    jobTitle: resume.title,
    description: site.description,
    worksFor: {
      "@type": "Organization",
      name: "Oak & Ash Technology",
      url: "https://oakandashtech.com",
    },
    address: {
      "@type": "PostalAddress",
      addressLocality: "Sacramento",
      addressRegion: "CA",
      addressCountry: "US",
    },
    sameAs: socials
      .filter((s) => s.icon === "github" || s.icon === "linkedin")
      .map((s) => s.href),
  };
}

export function websiteSchema() {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: site.name,
    url: abs("/"),
    publisher: { "@id": personId },
  };
}

interface PostSchemaInput {
  title: string;
  summary: string;
  date: Date;
  url: string;
  image?: string;
  tags?: string[];
}

export function blogPostingSchema(p: PostSchemaInput) {
  return {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: p.title,
    description: p.summary,
    datePublished: p.date.toISOString(),
    url: p.url,
    mainEntityOfPage: { "@type": "WebPage", "@id": p.url },
    ...(p.image ? { image: [abs(p.image)] } : {}),
    ...(p.tags && p.tags.length > 0 ? { keywords: p.tags.join(", ") } : {}),
    author: { "@type": "Person", "@id": personId, name: resume.name, url: abs("/") },
    publisher: { "@type": "Person", "@id": personId, name: resume.name, url: abs("/") },
  };
}
