document.addEventListener('DOMContentLoaded', async () => {
  const loadingEl = document.getElementById('loading');
  const bsrInfoEl = document.getElementById('bsr-info');
  const errorEl = document.getElementById('error');
  const errorMessageEl = document.getElementById('error-message');
  const refreshBtn = document.getElementById('refresh-btn');

  // 显示加载状态
  function showLoading() {
    loadingEl.style.display = 'block';
    bsrInfoEl.style.display = 'none';
    errorEl.style.display = 'none';
  }

  // 获取BSR信息的主要函数
  async function fetchBSRInfo() {
    try {
      // 显示加载状态
      showLoading();
      
      // 获取当前活动标签页
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      
      // 检查是否是Amazon页面
      if (!tab.url.includes('amazon.')) {
        showError('当前页面不是Amazon页面');
        return;
      }

      // 向content script发送消息获取BSR信息
      const response = await chrome.tabs.sendMessage(tab.id, { action: 'getBSR' });
      
      if (response && response.success) {
        const bsrData = response.data;
        
        if (bsrData.mainCategory || bsrData.subCategories.length > 0 || bsrData.sellerName) {
          displayBSRInfo(bsrData);
        } else {
          showError('未找到任何信息，请确保当前页面是Amazon商品详情页');
        }
      } else {
        showError('获取BSR信息失败');
      }
    } catch (error) {
      console.error('Error:', error);
      showError('插件执行出错，请刷新页面后重试');
    }
  }

  // 页面加载时自动获取BSR信息
  await fetchBSRInfo();

  // 点击loadingEl时获取BSR信息
  loadingEl.addEventListener('click', async () => {
    await fetchBSRInfo();
  })

  // 刷新按钮点击事件
  refreshBtn.addEventListener('click', async () => {
    await fetchBSRInfo();
  });

  function displayBSRInfo(data) {
    loadingEl.style.display = 'none';
    errorEl.style.display = 'none';
    bsrInfoEl.style.display = 'flex';

    // 显示卖家信息
    const sellerLinkEl = document.getElementById('seller-link');
    const sellerLabelEl = document.getElementById('seller-label');
    if (data.sellerName) {
      sellerLinkEl.textContent = data.sellerName;
      if (data.sellerUrl) {
        sellerLinkEl.href = data.sellerUrl;
      } else {
        sellerLinkEl.href = '#';
        sellerLinkEl.style.cursor = 'default';
        sellerLinkEl.style.textDecoration = 'none';
        sellerLinkEl.style.color = '#555';
      }
      sellerLabelEl.textContent = 'Sold by';
    } else {
      sellerLinkEl.textContent = '未找到';
      sellerLinkEl.href = '#';
      sellerLabelEl.textContent = 'Sold by';
    }

    // 显示主类目信息
    const mainCategoryContainer = document.querySelector('.main-category');

    if (data.mainCategory && data.mainRank) {
      // 确保显示正常的类目信息结构
      const existingNoCategories = mainCategoryContainer.querySelector('.no-categories');
      if (existingNoCategories) {
        existingNoCategories.remove();
      }

      let categoryItem = mainCategoryContainer.querySelector('.category-item');
      if (!categoryItem) {
        categoryItem = document.createElement('div');
        categoryItem.className = 'category-item';
        categoryItem.innerHTML = `
          <span class="category-name" id="main-category-name">-</span>
          <span class="rank" id="main-rank">-</span>
        `;
        mainCategoryContainer.appendChild(categoryItem);
      }

      const mainCategoryNameEl = document.getElementById('main-category-name');
      const mainRankEl = document.getElementById('main-rank');

      if (data.mainCategoryUrl) {
        mainCategoryNameEl.innerHTML = `<a href="${data.mainCategoryUrl}" target="_blank" class="category-link">${data.mainCategory}</a>`;
      } else {
        mainCategoryNameEl.textContent = data.mainCategory;
      }
      mainRankEl.textContent = `#${formatNumber(data.mainRank)}`;
    } else {
      // 移除原有的category-item并添加no-categories提示
      const categoryItem = mainCategoryContainer.querySelector('.category-item');
      if (categoryItem) {
        categoryItem.remove();
      }

      const noCategoriesDiv = document.createElement('div');
      noCategoriesDiv.className = 'no-categories';
      noCategoriesDiv.textContent = '无主类目排名';
      mainCategoryContainer.appendChild(noCategoriesDiv);
    }

    // 显示子类目信息
    const subCategoryListEl = document.getElementById('sub-category-list');
    subCategoryListEl.innerHTML = '';

    if (data.subCategories.length > 0) {
      data.subCategories.forEach(subCat => {
        const categoryDiv = document.createElement('div');
        categoryDiv.className = 'category-item';
        
        let categoryNameHtml;
        if (subCat.url) {
          categoryNameHtml = `<a href="${subCat.url}" target="_blank" class="category-link">${subCat.name}</a>`;
        } else {
          categoryNameHtml = subCat.category;
        }
        
        categoryDiv.innerHTML = `
          <span class="category-name">${categoryNameHtml}</span>
          <span class="rank">#${formatNumber(subCat.rank)}</span>
        `;
        subCategoryListEl.appendChild(categoryDiv);
      });
    } else {
      const noCategoriesDiv = document.createElement('div');
      noCategoriesDiv.className = 'no-categories';
      noCategoriesDiv.textContent = '无子类目排名';
      subCategoryListEl.appendChild(noCategoriesDiv);
    }
  }

  function showError(message) {
    loadingEl.style.display = 'none';
    bsrInfoEl.style.display = 'none';
    errorEl.style.display = 'block';
    errorMessageEl.textContent = message;
  }

  function formatNumber(num) {
    return parseInt(num).toLocaleString();
  }
});