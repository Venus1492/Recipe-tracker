1. automatically generated id to identify each added recipe. DateNow()
2. A category cannot be added if its the same as a category that already exists.
3. Each recipe will be an object
{
  id:
  Name:
  method:
  ingredients:
}

and held within an array: recipes.

recipes = [

  {
  id: Date.Now(),
  Name: "coulant",
  method: [],
  ingredients: [],
  categoryIds: [1,2]
  },

]

4. Each category will be an object


held within an array :

Categories = [
  {
    id: Date.now()
    name: desserts,
  },
  {
    id: Date.now()
    name: dinner parties,
  },

] 