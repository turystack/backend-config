declare function Transactional(options?: unknown): MethodDecorator
declare class PutEventsCommand {
  constructor(input: unknown)
}
declare class GetObjectCommand {
  constructor(input: unknown)
}
declare const eventBridge: { send: (command: unknown) => Promise<void> }
declare const storage: { send: (command: unknown) => Promise<void> }
declare const db: { transaction: (callback: () => Promise<void>) => Promise<void> }
declare const OrderCancelled: unknown
declare function persist(): Promise<void>

export class CancelOrderUseCase {
  constructor(
    private readonly publisherService: { publish: (event: unknown, payload: unknown) => void },
    private readonly notificationService: { send: (topic: unknown, input: unknown) => void },
    private readonly publisher: { publish: (event: unknown, payload: unknown) => void },
    private readonly repository: { get: (id: string) => Promise<unknown>; put: (id: string, row: unknown) => Promise<void> },
  ) {}

  // The outbox: the publisher writes the event in this transaction and sends
  // it after the commit.
  @Transactional()
  async execute() {
    await persist()
    this.publisherService.publish(OrderCancelled, { id: 'order-1' })
    this.notificationService.send(OrderCancelled, { identifier: 'order-1', payload: {}, recipients: { user_id: 'usr-1' } })
  }

  // A read through a client is not a side effect.
  @Transactional()
  async archive() {
    await storage.send(new GetObjectCommand({ Key: 'order-1' }))
    await persist()
  }

  // The bare decorator: the publisher under another name is still the outbox.
  @Transactional
  async close() {
    await persist()
    this.publisher.publish(OrderCancelled, { id: 'order-1' })
    this.notificationService.send(OrderCancelled, { identifier: 'order-1', payload: {}, recipients: { user_id: 'usr-1' } })
  }

  // A repository's get/put is the transaction's own work, not HTTP.
  async purge() {
    await db.transaction(async () => {
      await this.repository.get('order-1')
      await this.repository.put('order-1', {})
    })
  }

  // No transaction: a direct send leaves at once and nothing can roll back.
  async notify() {
    await eventBridge.send(new PutEventsCommand({ Entries: [] }))
  }
}

export async function run(publisherService: { publish: (event: unknown, payload: unknown) => void }) {
  await db.transaction(async () => {
    await persist()
    publisherService.publish(OrderCancelled, { id: 'order-1' })
  })
}
