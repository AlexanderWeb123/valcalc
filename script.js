// Конвертер валют с получением реальных курсов через открытый API
// Используем exchangerate-api.com (бесплатный ключ для демо) 
// + статический fallback для стабильной работы

const fromCurrency = document.getElementById('from-currency');
const toCurrency = document.getElementById('to-currency');
const amountInput = document.getElementById('amount');
const resultDisplay = document.getElementById('result-display');
const rateInfo = document.getElementById('rate-info');
const swapBtn = document.getElementById('swap-btn');
const refreshBtn = document.getElementById('refresh-rates');
const updateTimestamp = document.getElementById('update-timestamp');

// Статические резервные курсы относительно USD (если API недоступен)
const fallbackRates = {
  USD: 1,
  RUB: 92.5,
  EUR: 0.92,
  CNY: 7.24,
  GBP: 0.79,
  JPY: 151.2
};

let currentRates = { ...fallbackRates };
let isFetching = false;
let lastUpdate = null;

// Основная функция конвертации
function convertCurrency() {
  const amount = parseFloat(amountInput.value);
  if (isNaN(amount) || amount < 0) {
    resultDisplay.textContent = '—';
    rateInfo.textContent = 'Введите корректную сумму';
    return;
  }

  const from = fromCurrency.value;
  const to = toCurrency.value;

  if (!currentRates[from] || !currentRates[to]) {
    resultDisplay.textContent = 'Ошибка';
    rateInfo.textContent = 'Нет данных о валюте';
    return;
  }

  // Пересчёт через USD (базовая валюта курсов)
  const amountInUSD = amount / currentRates[from];
  const converted = amountInUSD * currentRates[to];

  resultDisplay.textContent = formatCurrency(converted, to);
  
  const rate = currentRates[to] / currentRates[from];
  rateInfo.textContent = `1 ${from} = ${formatRate(rate)} ${to}`;
}

function formatCurrency(value, currency) {
  try {
    return new Intl.NumberFormat('ru-RU', {
      style: 'currency',
      currency: currency,
      maximumFractionDigits: 2,
      minimumFractionDigits: 2
    }).format(value);
  } catch {
    return value.toFixed(2) + ' ' + currency;
  }
}

function formatRate(rate) {
  if (rate >= 1) return rate.toFixed(2);
  return rate.toFixed(4);
}

// Загрузка курсов с API
async function fetchRates() {
  if (isFetching) return;
  isFetching = true;
  
  try {
    // Бесплатный API exchangerate-api.com (демо-ключ, лимит 1500 запросов/мес)
    const response = await fetch('https://api.exchangerate-api.com/v4/latest/USD');
    if (!response.ok) throw new Error('Ответ сети не ок');
    
    const data = await response.json();
    if (data && data.rates) {
      // Добавляем только нужные нам валюты
      const needed = ['USD', 'RUB', 'EUR', 'CNY', 'GBP', 'JPY'];
      needed.forEach(code => {
        if (data.rates[code]) {
          currentRates[code] = data.rates[code];
        }
      });
      
      lastUpdate = new Date();
      updateTimestamp.textContent = `Обновлено: ${lastUpdate.toLocaleTimeString('ru-RU')}`;
      rateInfo.style.color = '#94a3b8';
    }
  } catch (error) {
    console.warn('Не удалось загрузить курсы, используются резервные:', error.message);
    // Оставляем fallbackRates
    if (!lastUpdate) {
      updateTimestamp.textContent = 'Резервные курсы (офлайн)';
    } else {
      updateTimestamp.textContent = `Последнее обновление: ${lastUpdate.toLocaleTimeString('ru-RU')} (резерв)`;
    }
    rateInfo.style.color = '#f97316';
  } finally {
    isFetching = false;
    convertCurrency(); // Пересчитать с новыми/старыми курсами
  }
}

// Обработчики событий
amountInput.addEventListener('input', convertCurrency);
fromCurrency.addEventListener('change', convertCurrency);
toCurrency.addEventListener('change', convertCurrency);

swapBtn.addEventListener('click', () => {
  const temp = fromCurrency.value;
  fromCurrency.value = toCurrency.value;
  toCurrency.value = temp;
  convertCurrency();
});

refreshBtn.addEventListener('click', () => {
  fetchRates();
});

// Инициализация
window.addEventListener('DOMContentLoaded', () => {
  // Установим начальные значения выпадающих списков
  fromCurrency.value = 'RUB';
  toCurrency.value = 'USD';
  
  // Загружаем курсы и сразу конвертируем
  fetchRates().then(() => {
    convertCurrency();
  });
  
  // Автообновление каждые 60 минут (опционально)
  setInterval(() => {
    fetchRates();
  }, 60 * 60 * 1000);
});