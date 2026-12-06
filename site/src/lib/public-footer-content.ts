import { parse } from 'yaml';
import footerSource from '../data/settings/public-footer.yml?raw';
import contactSource from '../data/settings/contact.yml?raw';
import { publicContactSchema, publicFooterSchema } from './public-footer';

export const publicFooter = publicFooterSchema.parse(parse(footerSource));
export const publicContact = publicContactSchema.parse(parse(contactSource));
