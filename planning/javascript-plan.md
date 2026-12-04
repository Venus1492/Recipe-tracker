addRecipe():
collects info from inputs and returns recipe object, added to recipes array:
{
  id: 
name: "" 
method steps: ["",""],
servings: 4,
ingredients: [
  {
    name: "",
    unit: ""
    quantity: 2 
  }
  img: ,
  categoryIds: [1,2]
]}

retrieve info from form inputs. name goes to name prop in recipe and so on. 
Creates recipe object and pushes to recipes array.


addIngredient()
Retrieve the ingredient name, unit and quantity.
Create an ingredient object.
Add that object to an ingredients array.
Clear the ingredient inputs so the user can enter another one
let name = document.querySelector('input: name: name')
let unit = document.querySelector('input: name: unit')
let qty = document.querySelector('input: name: qty')


editRecipe(id)
if id matches recipe.id, open recipe in form mode.
Allow changes


deleteRecipe(id) 

filter out (id !== recipe.id) 
Update recipes array with new array
assign result back to recipes


displayRecipeCard(recipe) 
takes recipe object and creates html elements by accessing recipe properties.

displayThumnails()
if recipe.categoriesIds[] includes category.id create thumbnail and display
find recipes whose categoryIds array contains the selected category's ID, then display their thumbnails.

createCategory(name) if category name === to categories category name return error
check for mayusculas and similar spellings.
if not: add object to categories array.

addRecipeToCategory: upon selection of category in recipe form: categoryId added to recipe.categoryIds


searchRecipes(name) if input includes name return recipe. 

scaleServings(qty, servings, newServings) takes each original ingredient qty, creates a copy and divides by number of servings then multiplies by new number of servings
let a = qty / servings
let b = a * newServings
return b 


