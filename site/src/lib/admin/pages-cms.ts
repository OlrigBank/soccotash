export const PAGES_CMS_REPOSITORY_URL =
  'https://app.pagescms.org/olrigbank/soccotash';
export const PAGES_CMS_BRANCH = 'development';

export const PAGES_CMS_BRANCH_URL = `${PAGES_CMS_REPOSITORY_URL}/${encodeURIComponent(PAGES_CMS_BRANCH)}`;
const branchUrl = PAGES_CMS_BRANCH_URL;

export type PagesCmsSection = {
  title: string;
  description: string;
  buttonLabel: string;
  href: string;
};

export const PAGES_CMS_SECTIONS: PagesCmsSection[] = [
  {
    title: 'Public-page footer',
    description: 'Edit the shared booking message, contact labels and footer menu. Edit telephone numbers and email under Contact details.',
    buttonLabel: 'Open Public-page footer',
    href: `${branchUrl}/file/public-footer`,
  },
  {
    title: 'Contact page',
    description: 'Edit the Contact page heading, introduction and enquiry guidance.',
    buttonLabel: 'Open Contact page',
    href: `${branchUrl}/file/contact-page`,
  },
  {
    title: 'Welcome page and poster',
    description: 'Edit the guest welcome topics, logo and shared printable poster. Retire old topics to preserve printed QR codes.',
    buttonLabel: 'Open Welcome page and poster',
    href: `${branchUrl}/file/welcome`,
  },
  {
    title: 'General pages',
    description:
      'Edit the home page, contact page, guest information and other general website pages.',
    buttonLabel: 'Open General pages',
    href: `${branchUrl}/collection/pages`,
  },
  {
    title: 'Listings',
    description:
      'Edit the Olrig Bank, Olrig Bank Max and independently offered Cottage listing content.',
    buttonLabel: 'Open Listings',
    href: `${branchUrl}/collection/listings`,
  },
  {
    title: 'Spaces',
    description:
      'Edit bedrooms, bathrooms, kitchens, lounges, gardens and other individual spaces.',
    buttonLabel: 'Open Spaces',
    href: `${branchUrl}/collection/spaces`,
  },
  {
    title: 'Local guide',
    description:
      'Edit attractions, restaurants, activities, events and local recommendations.',
    buttonLabel: 'Open Local guide',
    href: `${branchUrl}/collection/local-guide`,
  },
  {
    title: 'Site settings',
    description:
      'Edit the site title, description, public URL and default logo or image.',
    buttonLabel: 'Open Site settings',
    href: `${branchUrl}/file/site-settings`,
  },
  {
    title: 'Contact details',
    description:
      'Edit the public contact name, email address, telephone, WhatsApp number and address.',
    buttonLabel: 'Open Contact details',
    href: `${branchUrl}/file/contact-settings`,
  },
  {
    title: 'Navigation',
    description:
      'Edit the structure and order of the public website navigation.',
    buttonLabel: 'Open Navigation',
    href: `${branchUrl}/file/navigation`,
  },
  {
    title: 'Images',
    description:
      'Upload, browse and manage images used throughout the public website.',
    buttonLabel: 'Open Images',
    href: `${branchUrl}/media/images`,
  },
];
