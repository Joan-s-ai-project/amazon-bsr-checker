function extractBSRInfo() {
  const bsrInfo = {
    mainCategory: null,
    mainRank: null,
    mainCategoryUrl: null,
    subCategories: [],
    sellerName: null,
    sellerUrl: null
  };

  // 提取BSR信息 - 方法1: 从表格行提取
  const bsrRows = document.querySelectorAll('tr');
  let bsrFound = false;

  for (const row of bsrRows) {
    const th = row.querySelector('th');
    const td = row.querySelector('td');

    if (th && td && th.textContent.includes('Best Sellers Rank')) {
      // 找到BSR行
      const listItems = td.querySelectorAll('li');

      listItems.forEach((item, index) => {
        const text = item.textContent.trim();
        const link = item.querySelector('a');

        if (index === 0) {
          // 主类目
          const rankMatch = text.match(/#([\d,]+)/);
          const categoryMatch = text.match(/in\s+([^(]+)/);

          if (rankMatch) {
            bsrInfo.mainRank = rankMatch[1].replace(/,/g, '');
          }

          if (categoryMatch) {
            bsrInfo.mainCategory = categoryMatch[1].trim();
          }

          // 获取"See Top 100"链接
          const topLink = item.querySelector('a[href*="/gp/bestsellers/"]');
          if (topLink) {
            bsrInfo.mainCategoryUrl = topLink.href;
          }
        } else {
          // 子类目
          const rankMatch = text.match(/#([\d,]+)/);
          const categoryLink = item.querySelector('a[href*="/gp/bestsellers/"]');

          if (rankMatch) {
            // 提取类目名称 - 从 "#33 in Golf Club Bag Accessories" 格式中提取
            let categoryName = '';
            if (categoryLink) {
              // 如果有链接，从链接文本获取名称
              categoryName = categoryLink.textContent.trim();
            } else {
              // 如果没有链接，从文本中提取 "in" 后面的内容
              const nameMatch = text.match(/#[\d,]+\s+in\s+(.+)/);
              if (nameMatch) {
                categoryName = nameMatch[1].trim();
              }
            }

            if (categoryName) {
              bsrInfo.subCategories.push({
                rank: rankMatch[1].replace(/,/g, ''),
                name: categoryName,
                url: categoryLink ? categoryLink.href : null
              });
            }
          }
        }
      });
      bsrFound = true;
      break;
    }
  }

  // 提取BSR信息 - 方法2: 从span.a-list-item中提取（新增结构）
  if (!bsrFound) {
    const listItems = document.querySelectorAll('span.a-list-item');

    for (const item of listItems) {
      const boldText = item.querySelector('span.a-text-bold');

      if (boldText && boldText.textContent.includes('Best Sellers Rank:')) {
        // 获取主类目信息
        const itemText = item.textContent;
        const mainRankMatch = itemText.match(/#([\d,]+)\s+in\s+([^(]+)/);

        if (mainRankMatch) {
          bsrInfo.mainRank = mainRankMatch[1].replace(/,/g, '');
          bsrInfo.mainCategory = mainRankMatch[2].trim();

          // 获取主类目链接
          const mainLink = item.querySelector('a[href*="/gp/bestsellers/"]');
          if (mainLink) {
            bsrInfo.mainCategoryUrl = mainLink.href;
          }
        }

        // 获取子类目信息
        const subList = item.querySelector('ul.zg_hrsr');
        if (subList) {
          const subItems = subList.querySelectorAll('li');

          subItems.forEach(subItem => {
            const subText = subItem.textContent.trim();
            const subRankMatch = subText.match(/#([\d,]+)\s+in\s+/);
            const subLink = subItem.querySelector('a[href*="/gp/bestsellers/"]');

            if (subRankMatch && subLink) {
              bsrInfo.subCategories.push({
                rank: subRankMatch[1].replace(/,/g, ''),
                name: subLink.textContent.trim(),
                url: subLink.href
              });
            }
          });
        }

        bsrFound = true;
        break;
      }
    }
  }

  // 提取卖家信息
  const sellerLink = document.querySelector('#sellerProfileTriggerId');
  console.log('sellerLink:', sellerLink);
  if (sellerLink) {
    bsrInfo.sellerName = sellerLink.textContent.trim();
    bsrInfo.sellerUrl = sellerLink.href;
  } else {
    // 如果没有找到卖家信息，尝试从Manufacturer信息中获取
    const manufacturerRows = document.querySelectorAll('tr');
    for (const row of manufacturerRows) {
      const th = row.querySelector('th');
      const td = row.querySelector('td');
      if (th && td && th.textContent.trim().toLowerCase().includes('manufacturer')) {
        const manufacturerName = td.textContent.trim();
        if (manufacturerName) {
          bsrInfo.sellerName = manufacturerName;
          bsrInfo.sellerUrl = null; // 制造商信息没有URL
          break;
        }
      }
    }
  }

  console.log('Final BSR info:', bsrInfo);

  return bsrInfo;
}

// 监听来自popup的消息
chrome.runtime.onMessage.addListener((request, _sender, sendResponse) => {
  if (request.action === 'getBSR') {
    const bsrData = extractBSRInfo();
    sendResponse({ success: true, data: bsrData });
  }
  return true;
});

// console.log('content.js loaded');
console.log(document);
// console.log(document.readyState); // interactive  DOM就绪，资源加载中  
extractBSRInfo();