import type { SocialPlatformId } from './types';

export interface SocialPlatformDescriptor {
  id: SocialPlatformId;
  name: string;
  shortName: string;
  status: 'active' | 'coming_soon';
  supportsOAuth: boolean;
  supportsLinkPost: boolean;
  supportsImagePost: boolean;
  supportsAnalytics: boolean;
  requiresAppReviewForProduction: boolean;
  description: string;
  docsUrl: string;
}

export const SOCIAL_PLATFORMS_REGISTRY: SocialPlatformDescriptor[] = [
  {
    id: 'facebook',
    name: 'Facebook Page',
    shortName: 'Facebook',
    status: 'active',
    supportsOAuth: true,
    supportsLinkPost: true,
    supportsImagePost: true,
    supportsAnalytics: true,
    requiresAppReviewForProduction: true,
    description:
      'Official Meta Graph API Page publishing with OAuth Page selection, 1200x630 Open Graph link previews, photo posts, and optional Page insights.',
    docsUrl: 'https://developers.facebook.com/docs/pages-api/',
  },
  {
    id: 'instagram',
    name: 'Instagram Professional',
    shortName: 'Instagram',
    status: 'coming_soon',
    supportsOAuth: false,
    supportsLinkPost: false,
    supportsImagePost: true,
    supportsAnalytics: false,
    requiresAppReviewForProduction: true,
    description:
      'Instagram Graph API image/carousel publishing for Business & Creator accounts linked to your Facebook Page.',
    docsUrl: 'https://developers.facebook.com/docs/instagram-platform/',
  },
  {
    id: 'telegram',
    name: 'Telegram Channels',
    shortName: 'Telegram',
    status: 'coming_soon',
    supportsOAuth: false,
    supportsLinkPost: true,
    supportsImagePost: true,
    supportsAnalytics: false,
    requiresAppReviewForProduction: false,
    description:
      'Official Telegram Bot API channel broadcasts for instant job alerts and exam PDF notices.',
    docsUrl: 'https://core.telegram.org/bots/api',
  },
  {
    id: 'whatsapp_business',
    name: 'WhatsApp Business',
    shortName: 'WhatsApp',
    status: 'coming_soon',
    supportsOAuth: false,
    supportsLinkPost: true,
    supportsImagePost: true,
    supportsAnalytics: false,
    requiresAppReviewForProduction: true,
    description:
      'Automated WhatsApp Cloud API broadcast integration coordinated with your existing WhatsApp publisher.',
    docsUrl: 'https://developers.facebook.com/docs/whatsapp/cloud-api/',
  },
  {
    id: 'x_twitter',
    name: 'X / Twitter',
    shortName: 'X',
    status: 'coming_soon',
    supportsOAuth: false,
    supportsLinkPost: true,
    supportsImagePost: true,
    supportsAnalytics: false,
    requiresAppReviewForProduction: false,
    description:
      'X API v2 OAuth 2.0 PKCE publishing for concise breaking recruitment and admit card alerts.',
    docsUrl: 'https://developer.x.com/en/docs/x-api',
  },
  {
    id: 'linkedin',
    name: 'LinkedIn Pages',
    shortName: 'LinkedIn',
    status: 'coming_soon',
    supportsOAuth: false,
    supportsLinkPost: true,
    supportsImagePost: true,
    supportsAnalytics: false,
    requiresAppReviewForProduction: true,
    description:
      'LinkedIn Marketing Community Management Organization posts for career and scholarship updates.',
    docsUrl: 'https://learn.microsoft.com/en-us/linkedin/marketing/',
  },
];

export function getSocialPlatformDescriptor(id: SocialPlatformId): SocialPlatformDescriptor | undefined {
  return SOCIAL_PLATFORMS_REGISTRY.find((p) => p.id === id);
}
