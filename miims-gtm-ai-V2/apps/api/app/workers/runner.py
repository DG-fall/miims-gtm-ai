import time

import dramatiq
from dramatiq.brokers.redis import RedisBroker
from dramatiq.worker import Worker

from app.config import get_settings


def main() -> None:
    broker = RedisBroker(url=get_settings().redis_url)
    dramatiq.set_broker(broker)

    @dramatiq.actor(actor_name="t1_placeholder", queue_name="miims.placeholder")
    def t1_placeholder() -> None:
        """Acteur vide : aucun traitement métier en T1."""
        return

    worker = Worker(broker, worker_timeout=1000, queues={"miims.placeholder"})
    worker.start()
    try:
        while True:
            time.sleep(1)
    finally:
        worker.stop()


if __name__ == "__main__":
    main()
