import type { Schema, Struct } from '@strapi/strapi';

export interface ElementsCategoryItem extends Struct.ComponentSchema {
  collectionName: 'components_elements_category_items';
  info: {
    description: 'Category item with Medusa category handle reference';
    displayName: 'Category Item';
    icon: 'tag';
  };
  attributes: {
    categoryHandle: Schema.Attribute.String & Schema.Attribute.Required;
    image: Schema.Attribute.Media<'images'>;
    link: Schema.Attribute.String;
    title: Schema.Attribute.String & Schema.Attribute.Required;
  };
}

export interface ElementsHeroCard extends Struct.ComponentSchema {
  collectionName: 'components_elements_hero_cards';
  info: {
    description: 'Flanking campaign highlight card for desktop 3-column hero';
    displayName: 'Hero Card';
    icon: 'newspaper';
  };
  attributes: {
    badgeText: Schema.Attribute.String;
    ctaLink: Schema.Attribute.String;
    ctaText: Schema.Attribute.String;
    media: Schema.Attribute.Media<'images'>;
    subtitle: Schema.Attribute.String;
    title: Schema.Attribute.String & Schema.Attribute.Required;
  };
}

export interface ElementsHeroSlide extends Struct.ComponentSchema {
  collectionName: 'components_elements_hero_slides';
  info: {
    description: 'Individual campaign slide within the central hero carousel';
    displayName: 'Hero Slide';
    icon: 'images';
  };
  attributes: {
    badgeText: Schema.Attribute.String;
    ctaLink: Schema.Attribute.String;
    ctaText: Schema.Attribute.String;
    media: Schema.Attribute.Media<'images'>;
    mobileMedia: Schema.Attribute.Media<'images'>;
    subtitle: Schema.Attribute.Text;
    textAlignment: Schema.Attribute.Enumeration<['left', 'center', 'right']> &
      Schema.Attribute.DefaultTo<'left'>;
    title: Schema.Attribute.String & Schema.Attribute.Required;
  };
}

export interface ElementsValueProp extends Struct.ComponentSchema {
  collectionName: 'components_elements_value_props';
  info: {
    description: 'Storefront assurance and trust highlight item';
    displayName: 'Value Proposition';
    icon: 'shield';
  };
  attributes: {
    icon: Schema.Attribute.String;
    subtitle: Schema.Attribute.String & Schema.Attribute.Required;
    title: Schema.Attribute.String & Schema.Attribute.Required;
  };
}

export interface SectionsBanner extends Struct.ComponentSchema {
  collectionName: 'components_sections_banners';
  info: {
    description: 'Promotional or informational banner';
    displayName: 'Banner Section';
    icon: 'landscape';
  };
  attributes: {
    badgeText: Schema.Attribute.String;
    ctaLabel: Schema.Attribute.String;
    ctaLink: Schema.Attribute.String;
    hideSubtitle: Schema.Attribute.Boolean & Schema.Attribute.DefaultTo<false>;
    hideTitle: Schema.Attribute.Boolean & Schema.Attribute.DefaultTo<false>;
    media: Schema.Attribute.Media<'images'>;
    mobileMedia: Schema.Attribute.Media<'images'>;
    showSubtitle: Schema.Attribute.Boolean & Schema.Attribute.DefaultTo<true>;
    showTitle: Schema.Attribute.Boolean & Schema.Attribute.DefaultTo<true>;
    subtitle: Schema.Attribute.String;
    title: Schema.Attribute.String & Schema.Attribute.Required;
  };
}

export interface SectionsBenefitStrip extends Struct.ComponentSchema {
  collectionName: 'components_sections_benefit_strips';
  info: {
    description: 'Policy-backed trust, assurance, and benefit highlight strip';
    displayName: 'Benefit Strip';
    icon: 'shield';
  };
  attributes: {
    backgroundColor: Schema.Attribute.String;
    hideOnMobile: Schema.Attribute.Boolean & Schema.Attribute.DefaultTo<false>;
    hideSubtitle: Schema.Attribute.Boolean & Schema.Attribute.DefaultTo<false>;
    hideTitle: Schema.Attribute.Boolean & Schema.Attribute.DefaultTo<false>;
    items: Schema.Attribute.Component<'elements.value-prop', true>;
    showSubtitle: Schema.Attribute.Boolean & Schema.Attribute.DefaultTo<true>;
    showTitle: Schema.Attribute.Boolean & Schema.Attribute.DefaultTo<true>;
    subtitle: Schema.Attribute.String;
    title: Schema.Attribute.String;
  };
}

export interface SectionsCategoryTiles extends Struct.ComponentSchema {
  collectionName: 'components_sections_category_tiles';
  info: {
    description: 'Category navigation tiles referencing Medusa category handles';
    displayName: 'Category Tiles';
    icon: 'grid';
  };
  attributes: {
    desktopVisibleItems: Schema.Attribute.Integer & Schema.Attribute.DefaultTo<6>;
    hideSubtitle: Schema.Attribute.Boolean & Schema.Attribute.DefaultTo<false>;
    hideTitle: Schema.Attribute.Boolean & Schema.Attribute.DefaultTo<false>;
    items: Schema.Attribute.Component<'elements.category-item', true>;
    layout: Schema.Attribute.Enumeration<['grid', 'carousel', 'tiles', 'circular_rail']> &
      Schema.Attribute.DefaultTo<'circular_rail'>;
    mobileVisibleItems: Schema.Attribute.Integer & Schema.Attribute.DefaultTo<3>;
    showSubtitle: Schema.Attribute.Boolean & Schema.Attribute.DefaultTo<true>;
    showTitle: Schema.Attribute.Boolean & Schema.Attribute.DefaultTo<true>;
    sliderEnabled: Schema.Attribute.Boolean & Schema.Attribute.DefaultTo<false>;
    subtitle: Schema.Attribute.String;
    title: Schema.Attribute.String;
  };
}

export interface SectionsCollectionCarousel extends Struct.ComponentSchema {
  collectionName: 'components_sections_collection_carousels';
  info: {
    description: 'Collection carousel referencing Medusa collection handle';
    displayName: 'Collection Carousel';
    icon: 'slideshow';
  };
  attributes: {
    collectionHandle: Schema.Attribute.String & Schema.Attribute.Required;
    desktopVisibleItems: Schema.Attribute.Integer & Schema.Attribute.DefaultTo<5>;
    hideSubtitle: Schema.Attribute.Boolean & Schema.Attribute.DefaultTo<false>;
    hideTitle: Schema.Attribute.Boolean & Schema.Attribute.DefaultTo<false>;
    limit: Schema.Attribute.Integer & Schema.Attribute.DefaultTo<8>;
    mobileVisibleItems: Schema.Attribute.Integer & Schema.Attribute.DefaultTo<2>;
    showSubtitle: Schema.Attribute.Boolean & Schema.Attribute.DefaultTo<true>;
    showTitle: Schema.Attribute.Boolean & Schema.Attribute.DefaultTo<true>;
    sliderEnabled: Schema.Attribute.Boolean & Schema.Attribute.DefaultTo<true>;
    subtitle: Schema.Attribute.String;
    title: Schema.Attribute.String & Schema.Attribute.Required;
    viewAllLink: Schema.Attribute.String;
  };
}

export interface SectionsHero extends Struct.ComponentSchema {
  collectionName: 'components_sections_heroes';
  info: {
    description: 'Main hero banner with support for single banner or 3-column campaign layout';
    displayName: 'Hero Section';
    icon: 'picture';
  };
  attributes: {
    badgeText: Schema.Attribute.String;
    ctaLink: Schema.Attribute.String;
    ctaText: Schema.Attribute.String;
    hideSubtitle: Schema.Attribute.Boolean & Schema.Attribute.DefaultTo<false>;
    hideTitle: Schema.Attribute.Boolean & Schema.Attribute.DefaultTo<false>;
    layoutVariant: Schema.Attribute.Enumeration<['single_banner', 'three_column']> &
      Schema.Attribute.DefaultTo<'single_banner'>;
    leftCards: Schema.Attribute.Component<'elements.hero-card', true> &
      Schema.Attribute.SetMinMax<
        {
          max: 3;
          min: 0;
        },
        number
      >;
    media: Schema.Attribute.Media<'images' | 'videos'>;
    mobileMedia: Schema.Attribute.Media<'images' | 'videos'>;
    rightCards: Schema.Attribute.Component<'elements.hero-card', true> &
      Schema.Attribute.SetMinMax<
        {
          max: 3;
          min: 0;
        },
        number
      >;
    showSubtitle: Schema.Attribute.Boolean & Schema.Attribute.DefaultTo<true>;
    showTitle: Schema.Attribute.Boolean & Schema.Attribute.DefaultTo<true>;
    slides: Schema.Attribute.Component<'elements.hero-slide', true> &
      Schema.Attribute.SetMinMax<
        {
          max: 5;
          min: 0;
        },
        number
      >;
    subtitle: Schema.Attribute.Text;
    textAlignment: Schema.Attribute.Enumeration<['left', 'center', 'right']> &
      Schema.Attribute.DefaultTo<'center'>;
    title: Schema.Attribute.String & Schema.Attribute.Required;
  };
}

export interface SectionsProductCarousel extends Struct.ComponentSchema {
  collectionName: 'components_sections_product_carousels';
  info: {
    description: 'Product carousel referencing collection, category, or product handles';
    displayName: 'Product Carousel';
    icon: 'carousel';
  };
  attributes: {
    categoryHandle: Schema.Attribute.String;
    collectionHandle: Schema.Attribute.String;
    desktopVisibleItems: Schema.Attribute.Integer & Schema.Attribute.DefaultTo<5>;
    hideSubtitle: Schema.Attribute.Boolean & Schema.Attribute.DefaultTo<false>;
    hideTitle: Schema.Attribute.Boolean & Schema.Attribute.DefaultTo<false>;
    limit: Schema.Attribute.Integer & Schema.Attribute.DefaultTo<8>;
    mobileVisibleItems: Schema.Attribute.Integer & Schema.Attribute.DefaultTo<2>;
    productHandles: Schema.Attribute.JSON;
    showSubtitle: Schema.Attribute.Boolean & Schema.Attribute.DefaultTo<true>;
    showTitle: Schema.Attribute.Boolean & Schema.Attribute.DefaultTo<true>;
    sliderEnabled: Schema.Attribute.Boolean & Schema.Attribute.DefaultTo<true>;
    subtitle: Schema.Attribute.String;
    title: Schema.Attribute.String & Schema.Attribute.Required;
    viewAllLink: Schema.Attribute.String;
  };
}

export interface SectionsProductGrid extends Struct.ComponentSchema {
  collectionName: 'components_sections_product_grids';
  info: {
    description: 'Product grid section referencing collection or category handles';
    displayName: 'Product Grid';
    icon: 'apps';
  };
  attributes: {
    categoryHandle: Schema.Attribute.String;
    collectionHandle: Schema.Attribute.String;
    columns: Schema.Attribute.Integer & Schema.Attribute.DefaultTo<4>;
    desktopVisibleItems: Schema.Attribute.Integer & Schema.Attribute.DefaultTo<4>;
    hideSubtitle: Schema.Attribute.Boolean & Schema.Attribute.DefaultTo<false>;
    hideTitle: Schema.Attribute.Boolean & Schema.Attribute.DefaultTo<false>;
    limit: Schema.Attribute.Integer & Schema.Attribute.DefaultTo<12>;
    mobileVisibleItems: Schema.Attribute.Integer & Schema.Attribute.DefaultTo<2>;
    productHandles: Schema.Attribute.JSON;
    showSubtitle: Schema.Attribute.Boolean & Schema.Attribute.DefaultTo<true>;
    showTitle: Schema.Attribute.Boolean & Schema.Attribute.DefaultTo<true>;
    sliderEnabled: Schema.Attribute.Boolean & Schema.Attribute.DefaultTo<true>;
    subtitle: Schema.Attribute.String;
    title: Schema.Attribute.String & Schema.Attribute.Required;
    viewAllLink: Schema.Attribute.String;
  };
}

export interface SectionsPromotionalCta extends Struct.ComponentSchema {
  collectionName: 'components_sections_promotional_ctas';
  info: {
    description: 'Call-to-action block with badges, links, and media';
    displayName: 'Promotional CTA';
    icon: 'bullhorn';
  };
  attributes: {
    badgeText: Schema.Attribute.String;
    ctaLink: Schema.Attribute.String & Schema.Attribute.Required;
    ctaText: Schema.Attribute.String & Schema.Attribute.Required;
    description: Schema.Attribute.Text;
    hideSubtitle: Schema.Attribute.Boolean & Schema.Attribute.DefaultTo<false>;
    hideTitle: Schema.Attribute.Boolean & Schema.Attribute.DefaultTo<false>;
    image: Schema.Attribute.Media<'images'>;
    layout: Schema.Attribute.Enumeration<['split', 'centered', 'card']> &
      Schema.Attribute.DefaultTo<'split'>;
    showSubtitle: Schema.Attribute.Boolean & Schema.Attribute.DefaultTo<true>;
    showTitle: Schema.Attribute.Boolean & Schema.Attribute.DefaultTo<true>;
    title: Schema.Attribute.String & Schema.Attribute.Required;
  };
}

export interface SectionsRichText extends Struct.ComponentSchema {
  collectionName: 'components_sections_rich_texts';
  info: {
    description: 'Rich text and policy content block';
    displayName: 'Rich Text';
    icon: 'file';
  };
  attributes: {
    content: Schema.Attribute.RichText & Schema.Attribute.Required;
  };
}

export interface SectionsSaleBanner extends Struct.ComponentSchema {
  collectionName: 'components_sections_sale_banners';
  info: {
    description: 'Sale banner with countdown timer and highlight';
    displayName: 'Sale Banner';
    icon: 'price-tag';
  };
  attributes: {
    backgroundColor: Schema.Attribute.String;
    badgeText: Schema.Attribute.String;
    ctaLink: Schema.Attribute.String;
    ctaText: Schema.Attribute.String;
    disclaimerText: Schema.Attribute.String;
    discountHighlight: Schema.Attribute.String;
    hideSubtitle: Schema.Attribute.Boolean & Schema.Attribute.DefaultTo<false>;
    hideTitle: Schema.Attribute.Boolean & Schema.Attribute.DefaultTo<false>;
    showSubtitle: Schema.Attribute.Boolean & Schema.Attribute.DefaultTo<true>;
    showTitle: Schema.Attribute.Boolean & Schema.Attribute.DefaultTo<true>;
    timerEndDate: Schema.Attribute.DateTime;
    title: Schema.Attribute.String & Schema.Attribute.Required;
  };
}

export interface SharedSeo extends Struct.ComponentSchema {
  collectionName: 'components_shared_seos';
  info: {
    description: 'SEO metadata component';
    displayName: 'SEO';
    icon: 'search';
  };
  attributes: {
    canonicalUrl: Schema.Attribute.String;
    keywords: Schema.Attribute.Text;
    metaDescription: Schema.Attribute.Text & Schema.Attribute.Required;
    metaTitle: Schema.Attribute.String & Schema.Attribute.Required;
    preventIndexing: Schema.Attribute.Boolean & Schema.Attribute.DefaultTo<false>;
    shareImage: Schema.Attribute.Media<'images'>;
  };
}

declare module '@strapi/strapi' {
  export namespace Public {
    export interface ComponentSchemas {
      'elements.category-item': ElementsCategoryItem;
      'elements.hero-card': ElementsHeroCard;
      'elements.hero-slide': ElementsHeroSlide;
      'elements.value-prop': ElementsValueProp;
      'sections.banner': SectionsBanner;
      'sections.benefit-strip': SectionsBenefitStrip;
      'sections.category-tiles': SectionsCategoryTiles;
      'sections.collection-carousel': SectionsCollectionCarousel;
      'sections.hero': SectionsHero;
      'sections.product-carousel': SectionsProductCarousel;
      'sections.product-grid': SectionsProductGrid;
      'sections.promotional-cta': SectionsPromotionalCta;
      'sections.rich-text': SectionsRichText;
      'sections.sale-banner': SectionsSaleBanner;
      'shared.seo': SharedSeo;
    }
  }
}
