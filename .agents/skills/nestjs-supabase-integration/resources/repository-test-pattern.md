# Repository test pattern (mocked Supabase client)

```ts
describe('ProductRepository', () => {
  let repository: ProductRepository;
  const mockMapper = { entityToListDto: jest.fn(), toDomain: jest.fn() };

  const buildSupabaseMock = (result: { data: any; error: any }) => ({
    from: jest.fn().mockReturnThis(),
    select: jest.fn().mockReturnThis(),
    eq: jest.fn().mockReturnThis(),
    single: jest.fn().mockResolvedValue(result),
    then: undefined, // getAll() awaits the query builder itself; adjust to match actual chain
  });

  it('returns mapped data on success', async () => {
    const supabase = buildSupabaseMock({ data: [{ id: '1' }], error: null });
    mockMapper.entityToListDto.mockReturnValue([{ id: '1' }]);
    repository = new ProductRepository(supabase, mockMapper as any);

    const result = await repository.getAll();

    expect(result).toEqual([{ id: '1' }]);
    expect(mockMapper.entityToListDto).toHaveBeenCalledWith([{ id: '1' }]);
  });

  it('throws the domain exception when Supabase returns an error', async () => {
    const supabase = buildSupabaseMock({ data: null, error: { message: 'boom' } });
    repository = new ProductRepository(supabase, mockMapper as any);

    await expect(repository.getAll()).rejects.toBeInstanceOf(ProductException);
  });

  it('returns null when the row is not found', async () => {
    const supabase = buildSupabaseMock({ data: null, error: null });
    repository = new ProductRepository(supabase, mockMapper as any);

    const result = await repository.getById('missing-id');

    expect(result).toBeNull();
  });
});
```

Adjust the mocked chain (`from().select().eq().single()`) to match the
exact Supabase query builder calls the repository method under test
actually makes — mismatched mock chains are the most common cause of
false-passing repository tests.
