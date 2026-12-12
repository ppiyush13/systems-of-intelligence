from ground.ingestor.db import Store


def test_insert_is_idempotent(tmp_path):
    store = Store(str(tmp_path / "state.db"))
    packet = {
        "stream_epoch": "e1",
        "seq": 1,
        "kind": "telemetry_pulse",
        "tick": 1,
        "cash_usd": 4000000.0,
    }
    assert store.insert(packet) is True
    assert store.insert(packet) is False
    assert store.count() == 1
    assert store.count("telemetry_pulse") == 1
    store.set_cursor("e1", 1)
    assert store.last_seq() == 1
    assert store.latest("telemetry_pulse")["tick"] == 1
    store.close()
