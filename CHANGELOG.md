# Changelog

All notable changes to this integration are documented in this file. The format
follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project
uses [semantic versioning](https://semver.org/).

Describe each change under `## [Unreleased]` as you make it. The Release
workflow moves that section under the version it ships, and the section becomes
the notes of the version's GitHub Release.

## [Unreleased]

## [1.1.1] - 2026-12-24

### Security

- Runtime dependency `ws` updated to 8.23.4 (GHSA-37g9-w4hg-h9qr: memory exhaustion through unbounded automatic pong replies).

## [1.1.0] - 2026-12-16

### Added

- E.ON Next account device (United Kingdom, cloud): electricity and gas meter readings, account balance, Next Drive smart charging slot and next slot.
- Scene triggers _Next Drive charging slot started_ and _New meter reading_, scene action _Refresh E.ON Next data_, dashboard widget _E.ON Next_.
- "Test the connection" action, manifest texts and documentation in English, French, German and Spanish.

### Removed

- The demo devices, the Open-Meteo weather example and their tests from the template.

### Changed

- `@gladysassistant/integration-sdk` checked: 0.16.1 is already the latest version.

### Fixed

- Manifest: the e-mail and account number fields use the `string` type, as the store requires (it rejected `text`).

[Unreleased]: https://github.com/gboulvin/gladys-e-on-next/compare/v1.1.1...HEAD
[1.1.1]: https://github.com/gboulvin/gladys-e-on-next/compare/v1.1.0...v1.1.1
[1.1.0]: https://github.com/gboulvin/gladys-e-on-next/releases/tag/v1.1.0
