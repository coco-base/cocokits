import { breadcrumbAnatomy } from './breadcrumb.anatomy';
import { BREADCRUMB_LABELS } from './breadcrumb-labels';
import type { BreadcrumbParts, BreadcrumbProps, BreadcrumbRootProps } from './breadcrumb.types';

function rootProps({ ariaLabel, ariaLabelledBy, labels }: BreadcrumbProps): BreadcrumbRootProps {
  const label = ariaLabel === undefined || ariaLabel === '' ? undefined : ariaLabel;
  const labelledBy = ariaLabelledBy === undefined || ariaLabelledBy === '' ? undefined : ariaLabelledBy;
  const root: { class: string; 'aria-label'?: string; 'aria-labelledby'?: string } = {
    class: breadcrumbAnatomy.classes.root,
  };
  // The author's naming attributes win; with none given the landmark is named by `labels.root`.
  if (label !== undefined) root['aria-label'] = label;
  else if (labelledBy === undefined) root['aria-label'] = (labels ?? BREADCRUMB_LABELS).root;
  if (labelledBy !== undefined) root['aria-labelledby'] = labelledBy;
  return root;
}

/**
 * Computes the props of every Breadcrumb part. Pure: no DOM, same result on the server and the client. The
 * machine has no state, no event and no key. The landmark is named by the author's `aria-label`, else the
 * author's `aria-labelledby`, else `labels.root`.
 *
 * @param props - The author's naming attributes and the resolved labels; leave out for the defaults.
 * @returns The props of the seven parts.
 */
export function getBreadcrumbProps(props: BreadcrumbProps = {}): BreadcrumbParts {
  const { classes } = breadcrumbAnatomy;
  return {
    root: rootProps(props),
    list: { class: classes.list },
    item: { class: classes.item },
    link: { class: classes.link },
    page: { class: classes.page, 'aria-current': 'page' },
    separator: { class: classes.separator, 'aria-hidden': 'true' },
    ellipsis: { class: classes.ellipsis, 'aria-hidden': 'true' },
  };
}
