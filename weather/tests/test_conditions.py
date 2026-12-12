import json
import os
from pathlib import Path
import runpy
import tempfile
import time
import unittest
from unittest.mock import patch


MODULE = runpy.run_path(str(Path(__file__).resolve().parents[2] / "weather-fetch"))


class WeatherConditions(unittest.TestCase):
    def test_reads_current_wind_alongside_the_forecast(self):
        page = MODULE["ForecastPage"]()
        page.feed(
            '<p>Екатеринбург, погода сейчас: Мокрый снег с дождём. '
            'Температура воздуха +1°, ощущается как −4°. '
            'Скорость ветра 6,5 м/с, юго-восточный, порывы до 12 м/с.</p>'
            '<p>Екатеринбург, 12 декабря: утром −4°, днём +1°, ночью −6°.</p>'
        )
        report = page.forecast()
        self.assertEqual(report["wind_speed"], 6.5)
        self.assertEqual(report["wind_direction"], "юго-восточный")
        self.assertEqual(report["wind_gust"], 12)
        self.assertEqual(report["days"], [{"date": "12 декабря", "day": 1, "night": -6}])
        self.assertEqual(MODULE["weather_state"](report),
                         dict(event="sleet", clouds=2, strength=2, wind=2, direction=-1))

    def test_yandex_condition_names(self):
        examples = [
            ("Ясно", "none", 0, 0), ("Малооблачно", "none", 1, 0),
            ("Облачно с прояснениями", "none", 2, 0), ("Пасмурно", "none", 3, 0),
            ("Небольшой снег", "snow", 2, 1), ("Ливень", "rain", 2, 3),
            ("Гроза и дождь", "thunder", 3, 3), ("Туман", "fog", 2, 2),
        ]
        for label, event, clouds, strength in examples:
            with self.subTest(condition=label):
                result = MODULE["weather_state"]({"condition": label})
                self.assertEqual((result["event"], result["clouds"], result["strength"]),
                                 (event, clouds, strength))

    def test_old_cache_during_an_outage_preserves_reading_and_retries_with_cache(self):
        with tempfile.TemporaryDirectory() as directory:
            cache = Path(directory) / "plasma-desk/weather"
            cache.mkdir(parents=True)
            now = time.time()
            (cache / "yekaterinburg.json").write_text(json.dumps({
                "observed": now - 60, "checked": now - 20, "condition": "Небольшой снег",
            }))
            get_weather = MODULE["get_weather"]
            with patch.dict(os.environ, XDG_CACHE_HOME=directory, XDG_CONFIG_HOME=directory):
                with patch.dict(get_weather.__globals__, urlopen=unittest.mock.Mock(side_effect=OSError)):
                    record = get_weather()
                    self.assertTrue(record["error"])
                    self.assertEqual(record["observed"], now - 60)
                    self.assertEqual(record["weather"]["event"], "snow")
                    get_weather()
                    get_weather.__globals__["urlopen"].assert_called_once()


if __name__ == "__main__":
    unittest.main()
