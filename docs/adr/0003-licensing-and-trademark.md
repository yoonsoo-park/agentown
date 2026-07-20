# ADR 0003: Separate Code, SDK, Art, Assets, and Brand Rights

Status: Accepted policy; release notices require owner review

Date: 2026-07-17

## Decision

| Surface | Decision |
| --- | --- |
| Original app/simulation code | Apache License 2.0 after a root `LICENSE` is added |
| Reference TypeScript SDK/examples | Apache License 2.0 with package-local notice |
| Project-owned production art/audio | CC BY 4.0 with manifest attribution and changes |
| Third-party assets | Preserve upstream license; allow only rights compatible with redistribution and intended commercial use |
| Generated assets | Record tool/model, date, prompt/reference provenance, editor, provider terms, and human review; ship only after rights/originality review assigns a license |
| Agentown name/official logo | All rights reserved; not granted by code or art licenses; separate brand policy required |

This records project intent, not legal advice. The owner must approve notices,
trademark policy, contributor terms, and generated-asset treatment before public
release. Nothing is represented as Apache-2.0 or CC BY 4.0 until its actual
license/notice files exist.

## Required release surfaces

- root `LICENSE` with unmodified Apache 2.0 text and a `NOTICE`;
- `docs/TRADEMARK_POLICY.md`;
- `assets/ASSET_MANIFEST.yml` with path, creator, source, canonical license,
  modifications, and generated provenance;
- `CONTRIBUTING.md` certifying submission rights; and
- packaged SDK license and notices.

Accept project-owned CC BY 4.0, CC0, and reviewed CC BY 4.0 third-party assets by
default. Other permissive terms require compatibility review. Reject unknown,
no-license, noncommercial, no-derivatives, source-unclear, or
attribution-impossible assets. Keep unresolved prototypes out of production and
do not use third-party brands, likenesses, distinctive maps, or imitation prompts.

CC BY 4.0 permits sharing and adaptation, including commercial use, subject to
attribution and change notices, but not trademark rights: [deed](https://creativecommons.org/licenses/by/4.0/)
and [legal code](https://creativecommons.org/licenses/by/4.0/legalcode.en).
Apache 2.0 also excludes general trademark permission; use the canonical
[Apache License 2.0](https://www.apache.org/licenses/LICENSE-2.0) text.

## Consequences

Code/SDK users get a permissive license with a patent grant, art remains reusable
with attribution, and the brand stays distinct from forks. The cost is stricter
asset-manifest and packaging discipline.
