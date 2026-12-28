declare const db: { transaction: (callback: () => Promise<void>) => Promise<void> }
declare function persist(receipt: unknown): Promise<void>

export async function run(
  httpService: { post: (url: string, body: unknown) => Promise<unknown> },
  repository: { get: (id: string) => Promise<unknown>; put: (id: string, row: unknown) => Promise<void> },
) {
  // The call happens before the transaction; only its result goes in.
  const receipt = await fetch('https://provider.example/charge')
  const confirmation = await httpService.post('https://provider.example/confirm', {})

  await db.transaction(async () => {
    await persist(receipt)
    await persist(confirmation)
    // A repository's get/put is the transaction's own work, not HTTP.
    await repository.get('charge-1')
    await repository.put('charge-1', {})
  })
}

declare const Transactional: (options?: unknown) => MethodDecorator
declare function onAfterCommit(callback: () => Promise<void>): void

export class HoldSubscriptionUseCase {
  constructor(
    private readonly paymentGatewayPort: { hold: (id: string) => Promise<void> },
    private readonly subscriptionRepository: { update: (row: unknown) => Promise<void> },
    private readonly transport: { hold: (id: string) => Promise<void> },
  ) {}

  // The port answers first; the method that writes holds the transaction.
  async execute(id: string) {
    await this.paymentGatewayPort.hold(id)
    await this.write(id)
  }

  @Transactional()
  private async write(id: string) {
    await this.subscriptionRepository.update({ id })
    await this.transport.hold(id)

    onAfterCommit(async () => {
      await this.paymentGatewayPort.hold(id)
    })
  }
}
