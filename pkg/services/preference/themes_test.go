package pref

import (
	"testing"

	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
)

func TestSpaceXAITheme(t *testing.T) {
	assert.True(t, IsValidThemeID("spacexai"))

	theme := GetThemeByID("spacexai")
	require.NotNil(t, theme)
	assert.Equal(t, "dark", theme.Type)
	assert.True(t, theme.IsExtra)
}

func TestUnknownTheme(t *testing.T) {
	assert.False(t, IsValidThemeID("does-not-exist"))
	assert.Nil(t, GetThemeByID("does-not-exist"))
}
