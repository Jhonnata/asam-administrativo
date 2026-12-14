import { fromPackageJson, withNativeFederation } from '@angular-architects/native-federation/config';

const shared = fromPackageJson({
  singleton: true,
  strictVersion: true,
  requiredVersion: 'auto',
}).filter(['@angular/*', '@algures/*', '@ngrx/signals', 'rxjs'])
  .patch(['@angular/*'], { includeSecondaries: { keepAll: true } });

export default withNativeFederation({
  name: 'administrativo',
  exposes: {},
  sharedMappings: [],
  shared,
  skip: [
    '@angular/cdk/schematics', '@angular/material/schematics', '@angular/material/testing', '@angular/cdk/testing',
    '@angular/common/testing', '@angular/core/testing', '@angular/router/testing', '@angular/platform-browser/testing',
    'rxjs/ajax', 'rxjs/fetch', 'rxjs/testing', 'rxjs/webSocket',
  ],
  features: { denseExternals: true },
});