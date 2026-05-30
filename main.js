document.addEventListener('DOMContentLoaded', () => {
    const ingredientsInput = document.getElementById('ingredients');
    const apiKeyInput = document.getElementById('api-key');
    const generateBtn = document.getElementById('generate-btn');
    const loadingSection = document.getElementById('loading-section');
    const resultSection = document.getElementById('recipe-result');
    const recipeTitle = document.getElementById('recipe-title');
    const recipeContent = document.getElementById('recipe-content');
    const copyBtn = document.getElementById('copy-btn');

    generateBtn.addEventListener('click', generateRecipe);
    
    ingredientsInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            generateRecipe();
        }
    });

    copyBtn.addEventListener('click', () => {
        const textToCopy = recipeTitle.innerText + '\n\n' + recipeContent.innerText;
        navigator.clipboard.writeText(textToCopy).then(() => {
            const icon = copyBtn.querySelector('i');
            icon.className = 'fa-solid fa-check';
            setTimeout(() => {
                icon.className = 'fa-regular fa-copy';
            }, 2000);
        });
    });

    async function generateRecipe() {
        const ingredients = ingredientsInput.value.trim();
        const apiKey = apiKeyInput.value.trim();

        if (!ingredients) {
            alert('Veuillez entrer au moins un ingrédient.');
            return;
        }

        // Hide result, show loading
        resultSection.classList.add('hidden');
        loadingSection.classList.remove('hidden');

        try {
            if (!apiKey) {
                // Mock response for demo purposes if no API key is provided
                await simulateNetworkDelay();
                displayRecipe(getMockRecipe(ingredients));
            } else {
                // Call real Groq API
                const recipeText = await callGroqAPI(ingredients, apiKey);
                displayRecipe(recipeText);
            }
        } catch (error) {
            console.error(error);
            alert(`Erreur: ${error.message}\n\nVérifiez que votre clé API est correcte et active.`);
        } finally {
            loadingSection.classList.add('hidden');
        }
    }

    async function callGroqAPI(ingredients, apiKey) {
        const prompt = `Agis comme un chef étoilé créatif. 
Je te donne une liste d'ingrédients : ${ingredients}. 
Crée une recette délicieuse en utilisant tout ou partie de ces ingrédients (tu peux ajouter des ingrédients de base comme le sel, poivre, huile, etc.).
Formatte ta réponse en Markdown avec :
- Un titre accrocheur pour la recette (sur la première ligne, avec un #)
- Une liste des ingrédients nécessaires
- Les étapes de préparation numérotées
- Un petit conseil du chef à la fin.`;

        const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${apiKey}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                model: 'llama3-8b-8192',
                messages: [
                    {
                        role: 'system',
                        content: 'Tu es un chef cuisinier expert. Tu réponds toujours en français, de manière enthousiaste.'
                    },
                    {
                        role: 'user',
                        content: prompt
                    }
                ],
                temperature: 0.7,
                max_tokens: 1024
            })
        });

        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            throw new Error(errorData.error?.message || `API Error: ${response.status}`);
        }

        const data = await response.json();
        return data.choices[0].message.content;
    }

    function displayRecipe(markdownText) {
        // Extract title
        const lines = markdownText.split('\n');
        let title = 'Recette du Chef';
        let contentMarkdown = markdownText;

        if (lines[0].startsWith('# ')) {
            title = lines[0].replace('# ', '').trim();
            contentMarkdown = lines.slice(1).join('\n');
        }

        recipeTitle.textContent = title;
        
        // Parse markdown to HTML using marked.js (included in index.html)
        recipeContent.innerHTML = marked.parse(contentMarkdown);
        
        resultSection.classList.remove('hidden');
        
        // Scroll to result
        resultSection.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }

    function simulateNetworkDelay() {
        return new Promise(resolve => setTimeout(resolve, 1500));
    }

    function getMockRecipe(ingredients) {
        return `# Délice Démonstratif aux ${ingredients.split(',')[0] || 'Ingrédients'}

Ceci est une recette générée en mode démonstration car aucune clé API Groq n'a été fournie.

### Ingrédients
- ${ingredients}
- Un peu de magie du développeur
- Sel et poivre du moulin

### Préparation
1. **Étape 1 :** Préparez tous vos ingrédients sur le plan de travail.
2. **Étape 2 :** Mélangez l'ensemble avec amour.
3. **Étape 3 :** Faites cuire à feu moyen jusqu'à obtenir une belle coloration.

### 💡 Le conseil du chef
> "Pour une vraie recette générée par l'IA, ajoutez votre clé API Groq dans le champ prévu à cet effet !"`;
    }
});
