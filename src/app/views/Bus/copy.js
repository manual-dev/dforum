import { defineMessages } from '@formatjs/intl'

export default defineMessages({
  title: { id: 'bus.title', defaultMessage: 'process event bus' },
  description: {
    id: 'bus.description',
    defaultMessage:
      'these nested views share a process-local event. send a message, then stop and restart the listener to see how {on} and {off} work.'
  },
  on: { id: 'bus.on', defaultMessage: 'on' },
  off: { id: 'bus.off', defaultMessage: 'off' },
  sendEvent: { id: 'bus.sendEvent', defaultMessage: 'send an event' },
  message: { id: 'bus.message', defaultMessage: 'message' },
  send: { id: 'bus.send', defaultMessage: 'send' },
  eventListener: {
    id: 'bus.eventListener',
    defaultMessage: 'event listener'
  },
  noMessages: {
    id: 'bus.noMessages',
    defaultMessage: 'no messages yet'
  },
  lastMessage: {
    id: 'bus.lastMessage',
    defaultMessage: 'last message: {message}'
  },
  messagesReceived: {
    id: 'bus.messagesReceived',
    defaultMessage: 'messages received: {count}'
  },
  stopListening: {
    id: 'bus.stopListening',
    defaultMessage: 'stop listening'
  },
  startListening: {
    id: 'bus.startListening',
    defaultMessage: 'start listening'
  }
})
