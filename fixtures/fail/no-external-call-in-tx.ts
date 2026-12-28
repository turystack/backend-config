// fixture: 10 × ARC-CON-3
declare const db: { transaction: (callback: () => Promise<void>) => Promise<void> }
declare const axios: { post: (url: string, body: unknown) => Promise<void> }
declare const client: { request: (options: unknown) => Promise<void> }

export async function run() {
  await db.transaction(async () => {
    await fetch('https://provider.example/charge', { method: 'POST' })
    await axios.post('https://provider.example/charge', {})
    await client.request({ url: 'https://provider.example/charge' })
  })
}

export class ChargeUseCase {
  constructor(
    private readonly databaseService: { transaction: (callback: () => Promise<void>) => Promise<void> },
    private readonly httpService: {
      post: (url: string, body: unknown) => Promise<void>
      axiosRef: { post: (url: string, body: unknown) => Promise<void> }
    },
    private readonly http: { get: (url: string) => Promise<void> },
  ) {}

  // One diagnostic per call, each on the call.
  async execute() {
    await this.databaseService.transaction(async () => {
      await this.httpService.post('https://provider.example/charge', {})
      await this.httpService.axiosRef.post('https://provider.example/charge', {})
      await this.http.get('https://provider.example/charge')
    })
  }

  async run() {
    await this.databaseService.transaction(async () => {
      await fetch('https://provider.example/charge')
    })
  }
}

declare const Transactional: (options?: unknown) => MethodDecorator

export class RefundDuplicatePaymentUseCase {
  constructor(
    private readonly paymentGatewayPort: { createRefund: (input: unknown) => Promise<string> },
    private readonly databaseService: { transaction: (callback: () => Promise<void>) => Promise<void> },
  ) {}

  // The provider answers while the invoice's row is locked.
  @Transactional()
  async execute(input: unknown) {
    return this.paymentGatewayPort
      .createRefund(input)
  }

  @Transactional({ isolation: 'serializable' })
  async retry(input: unknown) {
    const refund = await this.paymentGatewayPort.createRefund(input)

    return refund
  }

  async inACallback(input: unknown) {
    await this.databaseService.transaction(async () => {
      await this.paymentGatewayPort.createRefund(input)
    })
  }
}
