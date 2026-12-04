let isEditing = false
let db
const request = indexedDB.open("recipe-organiser", 2)

request.addEventListener("upgradeneeded", () => {
  db = request.result
  db.createObjectStore("images", {
    keyPath: "id"
  })
})

request.addEventListener("success", () => {
  db = request.result
  const transaction = db.transaction("images", "readwrite")
  const store = transaction.objectStore("images")
  displayRecipeThumbnails(recipes)
  displayCategories(categories)
  showView('thumbnails-section')
})

const requestToPromise = (request) => {
  return new Promise((resolve, reject) => {
    request.addEventListener('success', () => {
      resolve(request.result)
    })
    request.addEventListener('error', () => {
      reject(request.error)
    })
  })
}

const getImage = async (imgId) => {
  if (imgId == null) return null
  const transaction = db.transaction("images", "readonly")
  const store = transaction.objectStore("images")
  let request = store.get(imgId)
  const imageRecord = await requestToPromise(request)
  return imageRecord
}

const addIngredient = () => {
  let name = document.querySelector('#name').value
  let unit = document.querySelector('#unit').value
  let qty = Number(document.querySelector('#qty').value)
  let ingredient = {
    name,
    unit,
    qty,
  }
  ingredients.push(ingredient)
  let list = document.createElement('li')
  list.textContent = `${ingredient.name}   ${qty}${ingredient.unit}`

  document.querySelector('#out-ingredients').appendChild(list)
  document.querySelector('#name').value = ""
  document.querySelector('#unit').value = ""
  document.querySelector('#qty').value = ""
}
let ingredients = []

let ingBtn = document.querySelector('#add-ingredient-btn')
ingBtn.addEventListener('click', addIngredient)



let method = []
const addStep = () => {
  let step = document.querySelector('#step').value
  method.push(step)
  let list = document.createElement('li')
  list.textContent = step
  document.querySelector('#out-method').appendChild(list)
  document.querySelector('#step').value = ""
}

document.querySelector('#add-step-btn').addEventListener('click', addStep)

let recipes = JSON.parse(localStorage.getItem("recipes")) || []
let categories = JSON.parse(localStorage.getItem("categories")) || []


let latestRecipe

const addRecipe = () => {
  let servings = Number(document.querySelector('#servings').value)
  let name = document.querySelector('#recipe-name').value
  let img = document.querySelector('#recipe-img').files[0]
  let categoryIds = getSelectedCategories()
  const imgId = Date.now()
  let imageRecord = {
    image: img,
    id: imgId,
  }
  let recipe = {
    id: Date.now(),
    name,
    servings,
    ingredients,
    method,
    imgId,
    categoryIds,
  }
  if (img) {
    const transaction = db.transaction("images", "readwrite")
    const store = transaction.objectStore("images")
    store.add(imageRecord)
  }
  latestRecipe = recipe
  recipes.push(recipe)
  localStorage.setItem('recipes', JSON.stringify(recipes))

  document.querySelector('#save-confirmation').hidden = false
  ingredients = []
  method = []
  document.querySelector('#recipe-name').value = ""
  document.querySelector('#servings').value = ""
}

document.querySelector('#recipe-form')
  .addEventListener('submit', (event) => {
    event.preventDefault()

    if (isEditing) {
      updateRecipe()
    } else {
      addRecipe()
    }
  })

document.querySelector('#delete-recipe-btn').addEventListener('click', () => {
  const confirmed = confirm('You are about to delete this recipe. Go ahead?')
  if (confirmed) {
    recipes = recipes.filter(recipe => recipe.id !== currentRecipe.id)
    localStorage.setItem('recipes', JSON.stringify(recipes))
  }
  displayRecipeThumbnails(recipes)
  showView('thumbnails-section')
})




const createCategory = () => {
  let name = document.querySelector('#create-category').value
  if (!name) {
    return
  }
  let category = {
    id: Date.now(),
    name,
    img: null
  }
  categories.push(category)
  localStorage.setItem('categories', JSON.stringify(categories))
  displayCategories(categories)
  document.querySelector('#create-category').value = ""
}

document.querySelector('#category-btn').addEventListener('click', createCategory)


const displayCategories = (categories) => {
  document.querySelector('#out-category').innerHTML = ""
  categories.forEach((category) => {
    let check = document.createElement('input')
    check.type = 'checkbox'
    check.id = category.id
    check.value = category.id
    let label = document.createElement('label')
    label.innerHTML = category.name
    label.htmlFor = check.id

    document.querySelector('#out-category').appendChild(label)
    document.querySelector('#out-category').appendChild(check)
  })
}

const getSelectedCategories = () => {
  let categoryIds = []
  let checked = document.querySelectorAll('#out-category input:checked')
  checked.forEach((check) => {
    categoryIds.push(Number(check.id))
  })
  return categoryIds
}

document.querySelector('#view-recipe-btn').addEventListener('click', () => {
  showView('recipe-card-section')
  displayRecipeCard(latestRecipe)
})

let currentRecipe
let currentServings
const displayRecipeCard = async (recipe) => {
  document.querySelector('#recipe-card-title').textContent = recipe.name
  document.querySelector('#current-servings').textContent = recipe.servings
  document.querySelector('#recipe-card-ingredients-list').innerHTML = ""
  document.querySelector('#recipe-card-method-list').innerHTML = ""
  recipe.ingredients.forEach((ingredient) => {
    let ing = document.createElement('li')
    ing.textContent = `${ingredient.name} ${ingredient.qty} ${ingredient.unit}`
    document.querySelector('#recipe-card-ingredients-list').appendChild(ing)
  })
  recipe.method.forEach((step) => {
    let st = document.createElement('li')
    st.textContent = step
    document.querySelector('#recipe-card-method-list').appendChild(st)

  })
  const imageRecord = await getImage(recipe.imgId)
  if (imageRecord) {
    const objUrl = URL.createObjectURL(imageRecord.image)
    document.querySelector('#recipe-card-img').src = objUrl
  } else {
    document.querySelector('#recipe-card-img').src = ""
  }
  currentRecipe = recipe
  currentServings = recipe.servings
}



const decreaseServings = () => {
  currentServings >= 1 && (currentServings -= 1)
  document.querySelector('#current-servings').textContent = currentServings
  displayIngredients(scaleQuantity())
}
document.querySelector('#decrease-servings').addEventListener('click', decreaseServings)


const increaseServings = () => {
  currentServings <= 199 && (currentServings += 1)
  document.querySelector('#current-servings').textContent = currentServings
  displayIngredients(scaleQuantity())
}
document.querySelector('#increase-servings').addEventListener('click', increaseServings)



const scaleQuantity = () => {
  return currentRecipe.ingredients.map((ingredient) => {
    let newQty = (ingredient.qty / currentRecipe.servings) * currentServings
    newQty = Math.round(newQty * 100) / 100
    let updatedIngredient = {
      name,
      unit,
      qty,
    }
    updatedIngredient.qty = newQty
    updatedIngredient.name = ingredient.name
    updatedIngredient.unit = ingredient.unit
    return updatedIngredient

  })
}

const displayIngredients = (ingredients) => {

  document.querySelector('#recipe-card-ingredients-list').textContent = ""
  ingredients.forEach((ingredient) => {
    let li = document.createElement('li')
    let qty = ingredient.qty
    li.textContent = `${ingredient.name} ${qty} ${ingredient.unit}`
    document.querySelector('#recipe-card-ingredients-list').appendChild(li)
  })
}

const showView = (viewId) => {
  document.querySelectorAll('.view').forEach((v) => {
    v.classList.add('hidden')
    v.id === viewId && v.classList.remove('hidden')
  })
}
const displayEditableIngredients = (ingredients) => {
  const output = document.querySelector('#out-ingredients')
  output.innerHTML = ""

  ingredients.forEach((ingredient, index) => {
    const li = document.createElement('li')
    li.classList.add('editable-list-item')
    const text = document.createElement('span')
    const deleteBtn = document.createElement('button')

    text.textContent = `${ingredient.name} ${ingredient.qty} ${ingredient.unit}`

    deleteBtn.type = 'button'
    deleteBtn.textContent = '×'

    deleteBtn.addEventListener('click', () => {
      ingredients.splice(index, 1)
      displayEditableIngredients(ingredients)
    })

    li.appendChild(text)
    li.appendChild(deleteBtn)
    output.appendChild(li)
  })
}


const displayEditableMethod = (method) => {
  const output = document.querySelector('#out-method')
  output.innerHTML = ""

  method.forEach((step, index) => {
    const li = document.createElement('li')
    li.classList.add('editable-list-item')
    const text = document.createElement('span')
    const deleteBtn = document.createElement('button')

    text.textContent = step

    deleteBtn.type = 'button'
    deleteBtn.textContent = '×'

    deleteBtn.addEventListener('click', () => {
      method.splice(index, 1)
      displayEditableMethod(method)
    })

    li.appendChild(text)
    li.appendChild(deleteBtn)
    output.appendChild(li)
  })
}

document.querySelector('#edit-btn').addEventListener('click', () => {
  isEditing = true

  ingredients = currentRecipe.ingredients
  method = currentRecipe.method

  showView('recipe-form-section')
  populateRecipeForm(currentRecipe)
})

const populateRecipeForm = (recipe) => {
  document.querySelector('#recipe-name').value = recipe.name
  document.querySelector('#servings').value = recipe.servings


  categories.forEach((category) => {
    const checkbox = document.querySelector(`#out-category input[id="${category.id}"]`)
    checkbox.checked = recipe.categoryIds.includes(category.id)
  })
  displayEditableIngredients(recipe.ingredients)
  displayEditableMethod(recipe.method)
}


const displayCategoryThumbnails = (categories) => {
  document.querySelector('#thumbnails').innerHTML = ""
  document.querySelector('#thumbnails-page-title').innerHTML = "My Categories"

  categories.forEach(async (category) => {
    let thumbnail = document.createElement('div')
    let deleteBtn = document.createElement('button')
    thumbnail.classList.add('recipe-thumbnail')
    deleteBtn.type = 'button'
    deleteBtn.textContent = 'x'
    deleteBtn.classList.add('delete-category-btn')
    let figure = document.createElement('figure')
    let img = document.createElement('img')
    let title = document.createElement('h3')


    let imgBtn = document.createElement('button')
    imgBtn.type = 'button'
    imgBtn.textContent = '+'
    let imgInput = document.createElement('input')
    imgInput.type = 'file'
    imgInput.accept = 'image/*'
    imgInput.hidden = true


    thumbnail.appendChild(deleteBtn)
    thumbnail.appendChild(imgInput)
    thumbnail.appendChild(imgBtn)
    const imageRecord = await getImage(category.imgId)
    if (imageRecord) {
      img.src = URL.createObjectURL(imageRecord.image)
    }

    imgBtn.addEventListener('click', (e) => {
      imgInput.click()
      e.stopPropagation()
    })
    imgInput.addEventListener('change', () => {
      let selectedFile = imgInput.files[0]
      let imgId = Date.now()
      let imageRecord = {
        id: imgId,
        image: selectedFile
      }
      const transaction = db.transaction("images", "readwrite")
      const store = transaction.objectStore("images")
      store.add(imageRecord)
      category.imgId = imgId
      localStorage.setItem('categories', JSON.stringify(categories))
      img.src = URL.createObjectURL(selectedFile)

    })
    deleteBtn.addEventListener('click', (e) => {
      e.stopPropagation()
      const confirmed = confirm('Are you sure you want to delete this category? Any recipes inside will remain in the section All Recipes')
      if (confirmed) {
        categories = categories.filter(cat => cat.id !== category.id)
        localStorage.setItem('categories', JSON.stringify(categories))
        recipes.forEach((recipe) => recipe.categoryIds = recipe.categoryIds.filter(id => id !== category.id))
        localStorage.setItem('recipes', JSON.stringify(recipes))
        displayCategoryThumbnails(categories)
      }
    })
    figure.appendChild(img)
    thumbnail.appendChild(figure)
    title.innerHTML = category.name
    thumbnail.appendChild(title)
    document.querySelector('#thumbnails').appendChild(thumbnail)

    thumbnail.addEventListener('click', () => {
      const filteredRecipes = recipes.filter((recipe) => recipe.categoryIds.includes(category.id))
      displayRecipeThumbnails(filteredRecipes)
      showView('thumbnails-section')
    })

  })
}

const updateRecipe = () => {
  currentRecipe.name = document.querySelector('#recipe-name').value
  currentRecipe.servings = Number(document.querySelector('#servings').value)
  currentRecipe.categoryIds = getSelectedCategories()

  const img = document.querySelector('#recipe-img').files[0]
  if (img) {
    const imgId = Date.now()
    const imageRecord = { id: imgId, image: img }
    const transaction = db.transaction("images", "readwrite")
    const store = transaction.objectStore("images")
    store.add(imageRecord)
    currentRecipe.imgId = imgId
  }
  localStorage.setItem('recipes', JSON.stringify(recipes))
  displayRecipeCard(currentRecipe)
  showView('recipe-card-section')

  isEditing = false
}




const displayRecipeThumbnails = (recipes) => {
  document.querySelector('#thumbnails').innerHTML = ""
  document.querySelector('#thumbnails-page-title').innerHTML = "All Recipes"

  recipes.forEach(async (recipe) => {
    let thumbnail = document.createElement('div')
    thumbnail.classList.add('recipe-thumbnail')
    let figure = document.createElement('figure')
    let img = document.createElement('img')
    let title = document.createElement('h3')
    title.innerHTML = recipe.name
    thumbnail.appendChild(title)
    figure.appendChild(img)
    thumbnail.appendChild(figure)
    document.querySelector('#thumbnails').appendChild(thumbnail)

    thumbnail.addEventListener('click', () => {
      displayRecipeCard(recipe)
      showView('recipe-card-section')
    })

    const imageRecord = await getImage(recipe.imgId)
    if (imageRecord) {
      const objUrl = URL.createObjectURL(imageRecord.image)
      img.src = objUrl
    } else {
      img.src = ""
    }
  })
}

const createMenu = () => {
  let categoriesItem = document.createElement('li')
  document.querySelector('#menu').appendChild(categoriesItem)
  let categoriesLink = document.createElement('a')
  categoriesLink.innerHTML = "Categories"
  categoriesItem.appendChild(categoriesLink)

  categoriesLink.addEventListener('click', () => {
    displayCategoryThumbnails(categories)
    showView('thumbnails-section')
  })

  let addRecipe = document.createElement('li')
  document.querySelector('#menu').appendChild(addRecipe)
  let addRecipeLink = document.createElement('a')
  addRecipe.appendChild(addRecipeLink)
  addRecipeLink.innerHTML = "Create Recipe"
  addRecipeLink.addEventListener('click', () => {
    showView('recipe-form-section')
  })

  let allRecipes = document.createElement('li')
  document.querySelector('#menu').appendChild(allRecipes)
  let allRecipesLink = document.createElement('a')
  allRecipes.appendChild(allRecipesLink)
  allRecipesLink.innerHTML = "All Recipes"
  allRecipesLink.addEventListener('click', () => {
    displayRecipeThumbnails(recipes)
    showView('thumbnails-section')
  })

}
createMenu()
