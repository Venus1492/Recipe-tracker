/* ==========================================================
   CONTENTS
   1. State              (the data the app keeps track of)
   2. Database           (IndexedDB, used for images)
   3. Views & navigation (showView, createMenu)
   4. Form: ingredients & steps
   5. Form: categories
   6. Save, update & delete recipes
   7. Editing an existing recipe (fills the form back in)
   8. Recipe card        (display + servings calculator)
   9. Thumbnails         (recipes and categories)
   10. Event listeners   (what happens when the user clicks)
   11. Start-up
   ========================================================== */


/* ==========================================================
   1. STATE
   ========================================================== */

// Saved data (persisted in localStorage)
let recipes = JSON.parse(localStorage.getItem("recipes")) || []
let categories = JSON.parse(localStorage.getItem("categories")) || []

// Lists being built while the form is filled in
let ingredients = []
let method = []

// Which recipe is being shown / edited
let latestRecipe
let currentRecipe
let currentServings
let isEditing = false


/* ==========================================================
   2. DATABASE (IndexedDB, used for images)
   ========================================================== */
let db
const request = indexedDB.open("recipe-organiser", 2)

request.addEventListener("upgradeneeded", () => {
  db = request.result
  db.createObjectStore("images", {
    keyPath: "id"
  })
})

// Once the database is ready, show the first screen
request.addEventListener("success", () => {
  db = request.result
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


/* ==========================================================
   3. VIEWS & NAVIGATION
   ========================================================== */
const showView = (viewId) => {
  document.querySelectorAll('.view').forEach((v) => {
    v.classList.add('hidden')
    v.id === viewId && v.classList.remove('hidden')
  })
}

const createMenu = () => {
  const menuItems = [
    {
      label: "Categories",
      onClick: () => {
        displayCategoryThumbnails()
        showView('thumbnails-section')
      }
    },
    {
      label: "Create Recipe",
      onClick: () => {
        if (isEditing) resetRecipeForm()
        showView('recipe-form-section')
      }
    },
    {
      label: "All Recipes",
      onClick: () => {
        displayRecipeThumbnails(recipes)
        showView('thumbnails-section')
      }
    }
  ]

  menuItems.forEach((item) => {
    let li = document.createElement('li')
    let link = document.createElement('a')
    link.innerHTML = item.label
    link.addEventListener('click', item.onClick)
    li.appendChild(link)
    document.querySelector('#menu').appendChild(li)
  })
}


/* ==========================================================
   4. FORM: INGREDIENTS & STEPS
   ========================================================== */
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

const addStep = () => {
  let step = document.querySelector('#step').value
  method.push(step)
  let list = document.createElement('li')
  list.textContent = step
  document.querySelector('#out-method').appendChild(list)
  document.querySelector('#step').value = ""
}


/* ==========================================================
   5. FORM: CATEGORIES
   ========================================================== */
const createCategory = () => {
  let name = document.querySelector('#create-category').value
  if (!name) {
    return
  }
  let category = {
    id: Date.now(),
    name,
  }
  categories.push(category)
  localStorage.setItem('categories', JSON.stringify(categories))
  displayCategories(categories)
  document.querySelector('#create-category').value = ""
}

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

// Removes one category's checkbox and label from the form, leaving the other ticks as they are
const removeCategoryFromForm = (categoryId) => {
  const checkbox = document.querySelector(`#out-category input[id="${categoryId}"]`)
  if (!checkbox) return
  checkbox.labels.forEach((label) => label.remove())
  checkbox.remove()
}

const getSelectedCategories = () => {
  let categoryIds = []
  let checked = document.querySelectorAll('#out-category input:checked')
  checked.forEach((check) => {
    categoryIds.push(Number(check.id))
  })
  return categoryIds
}


/* ==========================================================
   6. SAVE, UPDATE & DELETE RECIPES
   ========================================================== */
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

  resetRecipeForm()
  document.querySelector('#save-confirmation').hidden = false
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

  resetRecipeForm()
}

const deleteRecipe = () => {
  const confirmed = confirm('You are about to delete this recipe. Go ahead?')
  if (confirmed) {
    recipes = recipes.filter(recipe => recipe.id !== currentRecipe.id)
    localStorage.setItem('recipes', JSON.stringify(recipes))
    resetRecipeForm()
  }
  displayRecipeThumbnails(recipes)
  showView('thumbnails-section')
}


/* ==========================================================
   7. EDITING AN EXISTING RECIPE (fills the form back in)
   ========================================================== */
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

const startEditing = () => {
  isEditing = true

  ingredients = currentRecipe.ingredients
  method = currentRecipe.method

  // the delete button only makes sense for a recipe that already exists
  document.querySelector('#delete-recipe-btn').hidden = false

  showView('recipe-form-section')
  populateRecipeForm(currentRecipe)
}

// Empties the form and leaves editing mode, ready for a brand new recipe
const resetRecipeForm = () => {
  isEditing = false
  ingredients = []
  method = []

  // (not form.reset(): it would also wipe the category checkboxes inside <output>)
  const inputs = ['#recipe-name', '#servings', '#name', '#unit', '#qty', '#step', '#create-category', '#recipe-img']
  inputs.forEach((selector) => document.querySelector(selector).value = "")
  document.querySelectorAll('#out-category input:checked').forEach((check) => check.checked = false)

  document.querySelector('#out-ingredients').innerHTML = ""
  document.querySelector('#out-method').innerHTML = ""
  document.querySelector('#save-confirmation').hidden = true
  document.querySelector('#delete-recipe-btn').hidden = true
}


/* ==========================================================
   8. RECIPE CARD
   ========================================================== */

// --- showing a recipe ---
const displayRecipeCard = async (recipe) => {
  document.querySelector('#recipe-card-title').textContent = recipe.name
  document.querySelector('#current-servings').textContent = recipe.servings
  displayIngredients(recipe.ingredients)
  document.querySelector('#recipe-card-method-list').innerHTML = ""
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

const displayIngredients = (ingredients) => {
  document.querySelector('#recipe-card-ingredients-list').textContent = ""
  ingredients.forEach((ingredient) => {
    let li = document.createElement('li')
    let qty = ingredient.qty
    li.textContent = `${ingredient.name} ${qty} ${ingredient.unit}`
    document.querySelector('#recipe-card-ingredients-list').appendChild(li)
  })
}

// --- servings calculator ---
const scaleQuantity = () => {
  return currentRecipe.ingredients.map((ingredient) => {
    let newQty = (ingredient.qty / currentRecipe.servings) * currentServings
    newQty = Math.round(newQty * 100) / 100
    return {
      name: ingredient.name,
      unit: ingredient.unit,
      qty: newQty,
    }
  })
}

const decreaseServings = () => {
  currentServings >= 1 && (currentServings -= 1)
  document.querySelector('#current-servings').textContent = currentServings
  displayIngredients(scaleQuantity())
}

const increaseServings = () => {
  currentServings <= 199 && (currentServings += 1)
  document.querySelector('#current-servings').textContent = currentServings
  displayIngredients(scaleQuantity())
}


/* ==========================================================
   9. THUMBNAILS
   ========================================================== */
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

const displayCategoryThumbnails = () => {
  document.querySelector('#thumbnails').innerHTML = ""
  document.querySelector('#thumbnails-page-title').innerHTML = "My Categories"

  categories.forEach(async (category) => {
    let thumbnail = document.createElement('div')
    thumbnail.classList.add('recipe-thumbnail')
    let figure = document.createElement('figure')
    let img = document.createElement('img')
    let title = document.createElement('h3')

    // "x" button: delete the category
    let deleteBtn = document.createElement('button')
    deleteBtn.type = 'button'
    deleteBtn.textContent = 'x'
    deleteBtn.classList.add('delete-category-btn')

    // "+" button (with a hidden file input behind it): choose the category image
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
        removeCategoryFromForm(category.id)
        displayCategoryThumbnails()
      }
    })

    figure.appendChild(img)
    thumbnail.appendChild(figure)
    title.innerHTML = category.name
    thumbnail.appendChild(title)
    document.querySelector('#thumbnails').appendChild(thumbnail)

    // clicking the card shows the recipes in that category
    thumbnail.addEventListener('click', () => {
      const filteredRecipes = recipes.filter((recipe) => recipe.categoryIds.includes(category.id))
      displayRecipeThumbnails(filteredRecipes)
      showView('thumbnails-section')
    })
  })
}


/* ==========================================================
   10. EVENT LISTENERS (what happens when the user clicks)
   ========================================================== */

// Form: ingredients, steps, categories
document.querySelector('#add-ingredient-btn').addEventListener('click', addIngredient)
document.querySelector('#add-step-btn').addEventListener('click', addStep)
document.querySelector('#category-btn').addEventListener('click', createCategory)

// Form: save (adds a new recipe, or updates the one being edited) and delete
document.querySelector('#recipe-form').addEventListener('submit', (event) => {
  event.preventDefault()

  if (isEditing) {
    updateRecipe()
  } else {
    addRecipe()
  }
})
document.querySelector('#delete-recipe-btn').addEventListener('click', deleteRecipe)

// "View recipe" button on the save confirmation
document.querySelector('#view-recipe-btn').addEventListener('click', () => {
  showView('recipe-card-section')
  displayRecipeCard(latestRecipe)
})

// Recipe card: servings calculator and edit button
document.querySelector('#decrease-servings').addEventListener('click', decreaseServings)
document.querySelector('#increase-servings').addEventListener('click', increaseServings)
document.querySelector('#edit-btn').addEventListener('click', startEditing)


/* ==========================================================
   11. START-UP
   ========================================================== */
createMenu()
