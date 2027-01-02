# meetra-staging
Dedicated static staging hosting for Minglos; no production credentials or member data.

## Current workflow
Normal staging publication is `.github/workflows/staging-bollytech.yml` (exact tested source pins). Keep the separate `design-full.yml`, `design1.yml`, attendee preview and active QA/audit workflows. Never deploy old pinned revisions to the normal root.

## Retired superseded publishers (2 January 2027)
The following old same-root publication workflows had no active jobs or workflow references; removed from the active workflow directory. Full originals and run records remain recoverable via [the immutable prior commit](https://github.com/shubhamdangii/meetra-staging/tree/1a690695fbe96357e70ee4b2713128e96d3603ba/.github/workflows). Do not run or restore them without a specific reason.
- `city-carousel.yml`
- `homepage-theme-staging.yml`
- `staging-compact-past.yml`
- `staging-image-optimization.yml`
- `staging-christmas-v2.yml`
- `staging-upi.yml`
- `staging-santa-sleigh.yml`
- `staging-ui-dec19.yml`
