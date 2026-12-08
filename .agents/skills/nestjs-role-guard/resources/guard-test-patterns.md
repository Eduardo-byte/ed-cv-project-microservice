# Guard test patterns

## Unit test: bypass the guard to test handler logic

```ts
const app: TestingModule = await Test.createTestingModule({
  controllers: [UserController],
  providers: [{ provide: UserService, useValue: mockUserService }],
})
  .overrideGuard(AuthGuard)
  .useValue({ canActivate: () => true })
  .compile();
```

Use this when the test's purpose is the controller/service wiring, not the
guard itself — this is what `user.controller.spec.ts` does.

## e2e test: missing token is rejected

```ts
it('rejects requests without a bearer token', () => {
  return request(app.getHttpServer())
    .get('/users/all')
    .expect(401);
});
```

## e2e test: wrong role is rejected

```ts
it('rejects requests missing the required role', () => {
  return request(app.getHttpServer())
    .post('/users/invite')
    .set('Authorization', `Bearer ${validTokenForNonAdminUser}`)
    .send({ email: 'someone@example.com', role: 'user' })
    .expect(403);
});
```

Generate `validTokenForNonAdminUser` however the existing e2e setup mints
test tokens (check `test/` for an existing helper before writing a new
one — don't duplicate token-minting logic across e2e spec files).

## Why both layers matter

The unit test proves the handler does the right thing *given* a caller
passed the guard. The e2e test proves the guard chain itself actually
blocks the caller who shouldn't get through — mocking the guard in a unit
test can hide a real misconfiguration (e.g. a missing `@UseGuards`, wrong
guard order, or a role string typo) that only an end-to-end request would
catch.
