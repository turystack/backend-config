// fixture: 20 × ARC-CON-5
declare function Transactional(options?: unknown): MethodDecorator
declare class PutEventsCommand {
  constructor(input: unknown)
}
declare class SendMessageCommand {
  constructor(input: unknown)
}
declare const eventBridge: { send: (command: unknown) => Promise<void> }
declare const sqs: { sendMessage: (input: unknown) => { promise: () => Promise<void> } }
declare const sns: { publish: (input: unknown) => { promise: () => Promise<void> } }
declare const mailer: { sendMail: (input: unknown) => Promise<void>; send: (input: unknown) => Promise<void> }
declare const axios: { post: (url: string, body: unknown) => Promise<void> }
declare const db: { transaction: (callback: () => Promise<void>) => Promise<void> }
declare const OrderCancelled: unknown
declare function persist(): Promise<void>

export class CancelOrderUseCase {
  constructor(
    private readonly emailService: { send: (template: string, data: unknown, options: unknown) => Promise<void> },
    private readonly messagingService: { send: (template: string, data: unknown, options: unknown) => Promise<void> },
    private readonly httpService: { post: (url: string, body: unknown) => Promise<void> },
    private readonly eventEmitter: { emit: (name: string, payload: unknown) => boolean },
    private readonly mailService: { send: (template: string, data: unknown) => Promise<void> },
    private readonly http: { post: (url: string, body: unknown) => Promise<void> },
    private readonly eventBus: { publish: (event: unknown) => void; publishAll: (events: unknown[]) => void },
  ) {}

  @Transactional()
  async execute() {
    await persist()
    await eventBridge.send(new PutEventsCommand({ Entries: [] }))
    await eventBridge.send(new SendMessageCommand({ QueueUrl: 'orders' }))
    await sqs.sendMessage({ QueueUrl: 'orders' }).promise()
    await sns.publish({ TopicArn: 'orders' }).promise()
    await mailer.sendMail({ to: 'ana@acme.com' })
    await this.emailService.send('order-cancelled', {}, {})
    await this.messagingService.send('order-cancelled', {}, {})
    this.eventEmitter.emit('order.cancelled', {})
  }

  @Transactional({ isolationLevel: 'serializable' })
  async refund() {
    await persist()
    await fetch('https://provider.example/refund', { method: 'POST' })
    await axios.post('https://provider.example/refund', {})
    await this.httpService.post('https://provider.example/refund', {})
  }

  // The decorator without parentheses is the same transaction.
  @Transactional
  async close() {
    await persist()
    await this.mailService.send('order-closed', {})
    await mailer.send({ to: 'ana@acme.com' })
    await this.http.post('https://provider.example/close', {})
    // A CQRS event bus runs its handlers in process, at once — not the outbox.
    this.eventBus.publish(OrderCancelled)
    this.eventBus.publishAll([OrderCancelled])
  }

  // Inside a transaction callback the non-HTTP transports are this rule's; the
  // HTTP call beside them is ARC-CON-3's and is not counted here.
  async purge() {
    await db.transaction(async () => {
      await persist()
      await this.mailService.send('order-purged', {})
      this.eventBus.publish(OrderCancelled)
      await this.http.post('https://provider.example/purge', {})
    })
  }
}

export async function run() {
  await db.transaction(async () => {
    await persist()
    await eventBridge.send(new PutEventsCommand({ Entries: [] }))
    await sqs.sendMessage({ QueueUrl: 'orders' }).promise()
  })
}
