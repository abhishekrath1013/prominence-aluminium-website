/** The phone menu of the header: the four header links, then the rest of the site. */
export const mainMenu = [
  { label: "Products", href: "/products/" },
  { label: "About us", href: "/about-us/" },
  { label: "Blog", href: "/insights/" },
  { label: "Contact us", href: "/contact-us/" },
] as const;

export const moreMenu = [
  { label: "Residences", href: "/projects/" },
  { label: "Architects", href: "/architects/" },
  { label: "Fabricators", href: "/fabricators/" },
  { label: "Facade & skylights", href: "/facade-sky-lights/" },
] as const;

export const primaryNav = [
  { label: "Products", href: "/products/" },
  { label: "Projects", href: "/projects/" },
  { label: "About", href: "/about-us/" },
  { label: "Insights", href: "/insights/" },
] as const;

export const secondaryNav = [
  { label: "Architects", href: "/architects/" },
  { label: "Fabricators", href: "/fabricators/" },
  { label: "Contact", href: "/contact-us/" },
] as const;

export const footerLinks = {
  products: [
    { name: "Sliding Systems", href: "/sliding/" },
    { name: "Casement Systems", href: "/casement/" },
    { name: "Facade & Sky Lights", href: "/facade-sky-lights/" },
    { name: "All Products", href: "/products/" },
  ],
  company: [
    { name: "About Prominance", href: "/about-us/" },
    { name: "Projects", href: "/projects/" },
    { name: "Insights", href: "/insights/" },
    { name: "Architects", href: "/architects/" },
    { name: "Fabricators", href: "/fabricators/" },
    { name: "Contact", href: "/contact-us/" },
  ],
} as const;
