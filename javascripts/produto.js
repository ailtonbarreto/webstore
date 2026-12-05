// localStorage.clear()

window.onload = async function () {
  const produto = localStorage.getItem("produtoSelecionado");
  const img = localStorage.getItem("foto");
  let user_icon = document.querySelector(".login");
  let item_sair = document.querySelector(".item_sair");
  let menu_user = document.querySelector(".menu_user");
  const nome = localStorage.getItem("nome");
  const preco_de = localStorage.getItem("preco_de");
  const preco_por = localStorage.getItem("preco_por");

  if (produto) {
    document.getElementById("produtoSelecionado").innerHTML = `Parent: ${produto}`;
  } else {
    console.log("Nenhum produto encontrado");
  }

  if (img) {
    carregarImagem("imagemProduto", img);
  } else {
    console.log("Nenhuma imagem foi encontrada");
  }

  if (nome) {
    document.getElementById("nome").innerHTML = nome;
  } else {
    console.log("Nenhum nome foi encontrado");
  }

  if (preco_de) {
    document.getElementById("precode").innerHTML = preco_de;
  } else {
    console.log(" ");
  }

  if (preco_por) {
    document.getElementById("precopor").innerHTML = preco_por;
  } else {
    console.log(" ");
  }

  await carregarGrade(produto);
};

// ----------------------------------------------------------------------------
async function carregarGrade(produto) {
  const gradeContainer = document.getElementById("gradeProduto");
  gradeContainer.textContent = "Carregando variações...";

  try {
    const configResponse = await fetch("./database/db_estoque.json");
    if (!configResponse.ok) throw new Error("Não foi possível carregar a configuração do estoque.");

    const config = await configResponse.json();
    if (typeof config.tb_integracao !== "string") {
      throw new Error("A configuração não contém a URL do estoque.");
    }

    const response = await fetch(config.tb_integracao);
    if (!response.ok) throw new Error("Erro ao obter os dados da API.");

    const dados = await response.json();
    if (!Array.isArray(dados)) throw new Error("A resposta da API não contém uma lista de produtos.");

    if (dados.length && !dados.some(item => item.SKU != null)) {
      gradeContainer.textContent = "A API não retornou SKU por variação.";
      return;
    }

    const variacoesPorParent = new Map();
    dados.forEach(item => {
      const parent = String(item.PARENT);
      if (!variacoesPorParent.has(parent)) variacoesPorParent.set(parent, new Set());

      const sku = String(item.SKU || "").trim();
      const separador = sku.lastIndexOf("-");
      if (separador >= 0) {
        const variacao = sku.slice(separador + 1).trim();
        if (variacao) variacoesPorParent.get(parent).add(variacao);
      }
    });

    const grade = [...(variacoesPorParent.get(String(produto)) || [])];

    if (!grade.length) {
      gradeContainer.textContent = "Nenhuma variação encontrada.";
      return;
    }

    gradeContainer.textContent = "";
    grade.forEach(variacao => {
      const botao = document.createElement("button");
      botao.type = "button";
      botao.classList.add("add-to-cart-btn");
      botao.dataset.variation = variacao;
      botao.textContent = `+ Add ${variacao}`;
      gradeContainer.appendChild(botao);
    });
  } catch (error) {
    console.error("Erro ao carregar a grade do produto:", error);
    gradeContainer.textContent = "Não foi possível carregar as variações.";
  }
}

// ----------------------------------------------------------------------------
// USER

function toggle_menu() {
  if (menu_user.style.display === "block") {
    menu_user.style.display = "none";
  } else {
    menu_user.style.display = "block";
  }
}

user_icon.addEventListener("click", () => {
  menu_user.style.display = "block";
});

btn_close.addEventListener("click", () => {
  menu_user.style.display = "none";
});


document.addEventListener("DOMContentLoaded", updateCartCounter);

function carregarImagem(elementId, imgSrc) {
  const imagem = document.getElementById(elementId);
  imagem.src = imgSrc;
  imagem.onerror = () => {
    console.log(`Tentando recarregar imagem: ${imgSrc}`);
    setTimeout(() => {
      carregarImagem(elementId, imgSrc);
    }, 1000);
  };
}

function handleAddToCart(event) {
  const nome = document.getElementById("nome").textContent;
  const emissao = new Date().toISOString().slice(0, 10);
  let entrega = new Date();
  entrega.setDate(entrega.getDate() + 30);
  entrega = entrega.toISOString().slice(0, 10);

  const precoText = document.getElementById("precopor").textContent;
  const sku_cliente = localStorage.getItem("sku_cliente");
  const parent = document
    .getElementById("produtoSelecionado")
    .textContent.replace("Parent: ", "");
  const variacao = event.target.dataset.variation;

  if (!variacao) {
    console.error("Não foi possível identificar a variação do produto.");
    return;
  }

  const valor = parseFloat(precoText.replace("Por: R$", "").replace(",", ".").trim());

  if (isNaN(valor)) {
    console.log("Erro ao capturar o valor do preço");
    return;
  }

  const imagem = document.getElementById("imagemProduto").getAttribute("src");
  const sku = `${parent}-${variacao}`;

  add_to_cart({ imagem, nome, variacao, valor, quantidade: 1, sku_cliente, emissao, entrega, parent, sku });
  updateCartCounter();
}

function add_to_cart(product) {
  let cart = JSON.parse(localStorage.getItem("cart")) || [];
  const existingProductIndex = cart.findIndex((item) =>
    product.sku ? item.sku === product.sku : !item.sku && item.nome === product.nome
  );

  if (existingProductIndex >= 0) {
    cart[existingProductIndex].quantidade += 1;
  } else {
    cart.push(product);
  }

  localStorage.setItem("cart", JSON.stringify(cart));
  renderCartItems();
  updateCartCounter();
}

function updateCartCounter() {
  let cart = JSON.parse(localStorage.getItem("cart")) || [];
  const cartCounter = document.querySelector(".cart-counter");
  const totalItems = cart.reduce((acc, item) => acc + item.quantidade, 0);
  cartCounter.textContent = totalItems;
}

function renderCartItems() {
  cartItems.innerHTML = "";
  let cart = JSON.parse(localStorage.getItem("cart")) || [];

  const table = document.createElement("table");
  table.classList.add("cart-table");

  const tableHeader = `
    <tr>
      <th>imagem</th>
      <th>Produto</th>
      <th>Preço</th>
      <th>Quantidade</th>
      <th>Remover</th>
    </tr>
  `;

  cart.forEach((item, index) => {
    const row = document.createElement("tr");

    const imagemColuna = document.createElement("td");
    const imgElement = document.createElement("img");
    carregarImagemDynamic(imgElement, item.imagem);
    imgElement.alt = item.nome;
    imgElement.style.width = "50px";
    imagemColuna.appendChild(imgElement);
    row.appendChild(imagemColuna);

    const nomeColuna = document.createElement("td");
    nomeColuna.textContent = item.variacao
      ? `${item.nome} - ${item.variacao}`
      : item.nome;
    row.appendChild(nomeColuna);

    const valorColuna = document.createElement("td");
    valorColuna.textContent = `RS ${item.valor}`.replace(".", ",");
    row.appendChild(valorColuna);

    const quantidadeColuna = document.createElement("td");
    const quantidadeWrapper = document.createElement("div");
    quantidadeWrapper.classList.add("quantity-control");

    const minusButton = document.createElement("button");
    minusButton.textContent = "-";
    minusButton.classList.add("quantity-btn");
    minusButton.disabled = item.quantidade === 1;
    minusButton.addEventListener("click", () => {
      updateQuantity(index, item.quantidade - 1);
    });

    const quantidadeInput = document.createElement("input");
    quantidadeInput.type = "number";
    quantidadeInput.min = "1";
    quantidadeInput.value = item.quantidade || 1;
    quantidadeInput.classList.add("quantity-input");
    quantidadeInput.addEventListener("change", (event) => {
      updateQuantity(index, parseInt(event.target.value));
    });

    const plusButton = document.createElement("button");
    plusButton.textContent = "+";
    plusButton.classList.add("quantity-btn");
    plusButton.addEventListener("click", () => {
      updateQuantity(index, item.quantidade + 1);
    });

    quantidadeWrapper.appendChild(minusButton);
    quantidadeWrapper.appendChild(quantidadeInput);
    quantidadeWrapper.appendChild(plusButton);
    quantidadeColuna.appendChild(quantidadeWrapper);
    row.appendChild(quantidadeColuna);

    const removeColuna = document.createElement("td");
    const removeButton = document.createElement("img");
    removeButton.src = "./Assets/delete.png";
    removeButton.classList.add("remove-btn");
    removeButton.addEventListener("click", () => {
      removeFromCart(index);
    });
    removeColuna.appendChild(removeButton);
    row.appendChild(removeColuna);

    table.appendChild(row);
  });

  cartItems.appendChild(table);
  calcularSubtotal();
  updateCartCounter();
}

function carregarImagemDynamic(imgElement, src) {
  imgElement.src = src;
  imgElement.onerror = () => {
    console.log(`Tentando recarregar imagem: ${src}`);
    setTimeout(() => {
      carregarImagemDynamic(imgElement, src);
    }, 1000);
  };
}

function updateQuantity(index, newQuantity) {
  let cart = JSON.parse(localStorage.getItem("cart")) || [];
  cart[index].quantidade = parseInt(newQuantity);
  localStorage.setItem("cart", JSON.stringify(cart));
  renderCartItems();
  updateCartCounter();
}

function removeFromCart(index) {
  let cart = JSON.parse(localStorage.getItem("cart")) || [];
  cart.splice(index, 1);
  localStorage.setItem("cart", JSON.stringify(cart));
  renderCartItems();
  updateCartCounter();
}

function calcularSubtotal() {
  let cart = JSON.parse(localStorage.getItem("cart")) || [];
  let subtotal = 0;

  cart.forEach((item) => {
    const quantidade = item.quantidade || 1;
    subtotal += parseFloat(item.valor) * quantidade;
  });

  subtotalElement.textContent = `Subtotal: ${new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(subtotal)}`;

  localStorage.setItem("Subtotal", subtotal.toFixed(2));
}

document.addEventListener("DOMContentLoaded", () => {
  renderCartItems();
});

renderCartItems();

function toggleMenu() {
  var menu = document.getElementById("menu");
  if (menu.style.width === "100%") {
    menu.style.width = "0";
  } else {
    menu.style.width = "100%";
  }
}
