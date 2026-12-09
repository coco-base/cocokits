/** The built-in texts of the Breadcrumb. */
export interface BreadcrumbLabels {
  /** The name of the `nav` landmark when the author gives no `aria-label` or `aria-labelledby`. */
  readonly root: string;
}

/** Inputs of `getBreadcrumbProps`. */
export interface BreadcrumbProps {
  /** The author's `aria-label`. Wins over `labels.root`; an empty string counts as not given. */
  readonly ariaLabel?: string | undefined;
  /** The author's `aria-labelledby`: the id of the element that names the landmark. */
  readonly ariaLabelledBy?: string | undefined;
  /** The texts, already resolved by the adapter (instance, providers, app-wide, default). */
  readonly labels?: BreadcrumbLabels | undefined;
}

/** Props shared by every part. */
export interface BreadcrumbPartProps {
  /** The part's class from the anatomy. */
  readonly class: string;
}

/** Props of the root. Absent keys are not set. */
export interface BreadcrumbRootProps extends BreadcrumbPartProps {
  /** The author's label, else `labels.root`; absent when `aria-labelledby` is given alone. */
  readonly 'aria-label'?: string;
  /** The author's `aria-labelledby`. */
  readonly 'aria-labelledby'?: string;
}

/** Props of the current page. */
export interface BreadcrumbPageProps extends BreadcrumbPartProps {
  /** Always `'page'`. */
  readonly 'aria-current': 'page';
}

/** Props of the separator and the ellipsis: decorative marks. */
export interface BreadcrumbDecorationProps extends BreadcrumbPartProps {
  /** Always `'true'`. */
  readonly 'aria-hidden': 'true';
}

/** What `getBreadcrumbProps` returns. */
export interface BreadcrumbParts {
  /** The `nav` props. */
  readonly root: BreadcrumbRootProps;
  /** The `ol` props. */
  readonly list: BreadcrumbPartProps;
  /** The `li` props of an item. */
  readonly item: BreadcrumbPartProps;
  /** The `a` props. */
  readonly link: BreadcrumbPartProps;
  /** The props of the current page. */
  readonly page: BreadcrumbPageProps;
  /** The `li` props of a separator. */
  readonly separator: BreadcrumbDecorationProps;
  /** The props of the ellipsis. */
  readonly ellipsis: BreadcrumbDecorationProps;
}
