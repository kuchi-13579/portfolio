(function () {
  const data = window.WORKS_DATA;
  if (!data) return;

  const page = document.body.dataset.page;
  const encodePath = (path) => encodeURI(path);

  function createMedia(item, className = "media-frame") {
    const frame = document.createElement("figure");
    frame.className = className;

    if (item.type === "video") {
      const video = document.createElement("video");
      video.controls = true;
      video.muted = true;
      video.playsInline = true;
      video.preload = "metadata";
      video.src = encodePath(item.path);
      frame.append(video);
    } else {
      const image = document.createElement("img");
      image.loading = "lazy";
      image.decoding = "async";
      image.src = encodePath(item.path);
      image.alt = item.title || "作品图片";
      frame.append(image);
    }

    return frame;
  }

  function createCoverCard(item, index, href) {
    const card = document.createElement("a");
    card.className = "work-cover-card";
    card.href = href;

    const isVideoCover = /\.(mp4|webm|mov)$/i.test(item.cover);
    const media = createMedia({ type: isVideoCover ? "video" : "image", path: item.cover, title: item.title }, "cover-media");
    const coverImage = media.querySelector("img");
    if (coverImage) coverImage.loading = "eager";
    const coverVideo = media.querySelector("video");
    if (coverVideo) {
      coverVideo.removeAttribute("controls");
      coverVideo.autoplay = true;
      coverVideo.loop = true;
      coverVideo.muted = true;
      coverVideo.preload = "metadata";
      coverVideo.setAttribute("aria-hidden", "true");
    }
    const body = document.createElement("div");
    body.className = "cover-copy";
    body.innerHTML = `
      <span>${String(index + 1).padStart(2, "0")}</span>
      <small>DESIGN WORKS / CATEGORY</small>
      <h3>${item.title}</h3>
    `;

    card.append(media, body);
    return card;
  }

  function createVideoCard(item, index) {
    const article = document.createElement("article");
    article.className = "video-card";
    article.innerHTML = `
      <div class="video-card-heading">
        <span>${String(index + 1).padStart(2, "0")}</span>
        <small>${item.description}</small>
        <h2>${item.title}</h2>
      </div>
    `;

    const media = createMedia({ type: "video", path: item.path, title: item.title }, "video-media");
    const video = media.querySelector("video");
    if (video) {
      video.controls = true;
      video.loop = true;
      video.preload = "none";
    }
    article.append(media);
    return article;
  }

  function createShanshuiLoop(section) {
    const grid = document.createElement("div");
    grid.className = "media-grid poster-grid shanshui-loop-grid";
    const items = section.items;

    items.forEach((item, slotIndex) => {
      const frame = document.createElement("figure");
      frame.className = "media-frame shanshui-loop-card";

      const label = document.createElement("span");
      label.className = "shanshui-loop-label";
      label.textContent = String(slotIndex + 1).padStart(2, "0");

      const image = document.createElement("img");
      image.loading = "eager";
      image.decoding = "async";
      image.alt = `${section.title} ${label.textContent}`;

      let currentIndex = slotIndex;
      const setImage = () => {
        image.removeAttribute("src");
        requestAnimationFrame(() => {
          image.src = encodePath(items[currentIndex].path);
        });
      };

      setImage();
      window.setInterval(() => {
        currentIndex = (currentIndex + 1) % items.length;
        setImage();
      }, 3600);

      frame.append(label, image);
      grid.append(frame);
    });

    return grid;
  }

  function renderHome() {
    const target = document.querySelector("#homeWorkGrid");
    if (!target) return;
    target.replaceChildren(
      ...data.categories.map((category, index) => createCoverCard(category, index, category.href))
    );
  }

  function renderBrandOverview() {
    const target = document.querySelector("#brandGrid");
    if (!target) return;
    target.replaceChildren(
      ...data.brands.map((brand, index) => createCoverCard(brand, index, brand.href))
    );
  }

  function renderBrandDetail() {
    const brand = data.brands.find((item) => item.id === document.body.dataset.brand);
    if (!brand) return;

    const title = document.querySelector("#brandTitle");
    const target = document.querySelector("#brandSections");

    if (title) title.textContent = brand.title;
    if (!target) return;

    target.replaceChildren(
      ...brand.sections
        .filter((section) => section.items.length)
        .map((section, sectionIndex) => {
          const wrapper = document.createElement("section");
          wrapper.className = "work-section detail-section";
          wrapper.innerHTML = `
            <div class="section-heading compact-heading">
              <p class="section-index">${String(sectionIndex + 1).padStart(2, "0")}</p>
              <h2>${section.title}</h2>
            </div>
          `;

          const stack = document.createElement("div");
          stack.className = "detail-stack";
          section.items.forEach((item) => stack.append(createMedia(item, "detail-media")));
          wrapper.append(stack);
          return wrapper;
        })
    );
  }

  function renderGrouped(kind) {
    const target = document.querySelector(kind === "poster" ? "#posterSections" : "#identitySections");
    const sections = kind === "poster" ? data.posterSeries : data.identitySections;
    if (!target) return;

    target.replaceChildren(
      ...sections.map((section, sectionIndex) => {
        const wrapper = document.createElement("section");
        wrapper.className = "work-section grouped-section";
        wrapper.innerHTML = `
          <div class="section-heading compact-heading">
            <p class="section-index">${String(sectionIndex + 1).padStart(2, "0")}</p>
            <h2>${section.title}</h2>
          </div>
        `;

        if (kind === "poster" && section.title === "山水与美") {
          wrapper.append(createShanshuiLoop(section));
        } else {
          const grid = document.createElement("div");
          grid.className = kind === "poster" ? "media-grid poster-grid" : "media-grid identity-grid";
          section.items.forEach((item) => grid.append(createMedia(item)));
          wrapper.append(grid);
        }
        return wrapper;
      })
    );
  }

  function renderVideos() {
    const target = document.querySelector("#videoGrid");
    if (!target) return;
    target.replaceChildren(...data.videos.map((item, index) => createVideoCard(item, index)));
  }

  const renderers = {
    home: renderHome,
    "brand-overview": renderBrandOverview,
    "brand-detail": renderBrandDetail,
    poster: () => renderGrouped("poster"),
    identity: () => renderGrouped("identity"),
    video: renderVideos
  };

  renderers[page]?.();
})();
