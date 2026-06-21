const { EventEmitter } = require('events');

class PetEventBus extends EventEmitter {
  publish(event) {
    this.emit('pet-event', event);
  }

  subscribe(listener) {
    this.on('pet-event', listener);
    return () => this.off('pet-event', listener);
  }
}

module.exports = {
  PetEventBus,
};
