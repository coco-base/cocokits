/** Props of the root part. */
export interface SkeletonRootProps {
  /** The `cck-skeleton` block class. */
  readonly class: string;
  /** Always `'true'`: a skeleton is decorative and hidden from assistive technology. */
  readonly 'aria-hidden': 'true';
}

/** What `getSkeletonProps` returns. */
export interface SkeletonParts {
  /** The root props. */
  readonly root: SkeletonRootProps;
}
